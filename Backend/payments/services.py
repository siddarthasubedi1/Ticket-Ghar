"""Payment lifecycle.  INITIATED -> SUCCESS | FAILED | CANCELLED;  SUCCESS -> REFUNDED.

verify_payment() is idempotent: callbacks, page reloads and the reconciliation command can all call it
for the same payment any number of times and the booking is confirmed exactly once.
"""
import logging
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from bookings.models import Booking
from bookings.services import confirm_booking

from . import gateways
from .models import Payment, Refund

log = logging.getLogger("payments")
PENDING_GIVE_UP = timedelta(hours=2)
# Superseded or abandoned gateway attempts can still be paid, so they are re-checked for this long.
LATE_PAYMENT_WINDOW = timedelta(hours=24)


class PaymentRejected(Exception):
    pass


def return_base():
    return settings.FRONTEND_BASE_URL


@transaction.atomic
def initiate_payment(booking, gateway):
    booking = Booking.objects.select_for_update().get(pk=booking.pk)
    if booking.status != Booking.Status.PENDING:
        raise PaymentRejected("This booking is no longer waiting for payment.")
    if booking.expires_at and booking.expires_at <= timezone.now():
        raise PaymentRejected("Your seat hold has expired. Please choose again.")
    if booking.payments.filter(status=Payment.Status.SUCCESS).exists():
        raise PaymentRejected("This booking is already paid.")
    if gateway == Payment.Gateway.CASH:
        unpaid = Payment.objects.filter(booking__user=booking.user, gateway=gateway, status=Payment.Status.INITIATED,
                                        booking__status=Booking.Status.CONFIRMED).count()
        if unpaid >= 3:
            raise PaymentRejected("You already have 3 unpaid cash bookings. Please pay those first.")
    # Abandon older unfinished attempts so only one payment is live.
    booking.payments.filter(status=Payment.Status.INITIATED).update(status=Payment.Status.CANCELLED, failure_reason="Superseded")
    payment = Payment.objects.create(booking=booking, gateway=gateway, amount=booking.total_amount)
    if gateway == Payment.Gateway.CASH:
        confirm_booking(booking.pk)  # seats are booked now; money is collected later
        redirect = None
    elif gateway == Payment.Gateway.ESEWA:
        redirect = gateways.esewa_form(payment, return_base())
    else:
        info = gateways.khalti_initiate(payment, booking, return_base())
        payment.gateway_ref = info["pidx"]
        payment.payment_url = info["payment_url"]
        payment.save(update_fields=["gateway_ref", "payment_url", "updated_at"])
        redirect = {"action": info["payment_url"], "method": "GET", "fields": {}}
    return payment, redirect


def _transition(payment, new_status):
    if new_status != payment.status and new_status not in Payment.TRANSITIONS[payment.status]:
        raise PaymentRejected(f"Illegal payment transition {payment.status} -> {new_status}")
    payment.status = new_status


def _apply_success(payment, tx_id, response):
    """Mark verified success and confirm the booking. Caller holds the payment row lock."""
    _transition(payment, Payment.Status.SUCCESS)
    payment.transaction_id = tx_id or None
    payment.verification_response = response
    payment.verified_at = payment.paid_at = timezone.now()
    payment.failure_reason = ""
    payment.save()
    booking, outcome = confirm_booking(payment.booking_id)
    if outcome == "needs_refund":
        # Paid after the hold was lost and the seats/capacity are gone: refund in full, never keep the money.
        Refund.objects.get_or_create(
            payment=payment, reason="Seats were no longer available when payment arrived",
            defaults={"amount": payment.amount, "percent": 100},
        )
        log.warning("payment %s succeeded but booking %s could not be confirmed; refund raised", payment.reference, booking.code)
    elif outcome == "already_confirmed":
        if booking.payments.filter(status=Payment.Status.SUCCESS).exclude(pk=payment.pk).exists():
            Refund.objects.get_or_create(
                payment=payment, reason="Duplicate payment for an already paid booking",
                defaults={"amount": payment.amount, "percent": 100},
            )
            log.warning("duplicate payment %s for booking %s; refund raised", payment.reference, booking.code)
            return "duplicate_refund"
    if outcome != "needs_refund":
        # Paid online, so any open "cash in hand" promise for this booking must not be collected too.
        booking.payments.filter(gateway=Payment.Gateway.CASH, status=Payment.Status.INITIATED).update(
            status=Payment.Status.CANCELLED, failure_reason="Paid online"
        )
    return outcome


def _close(payment, new_status, response, reason=""):
    """Record an unsuccessful gateway answer. An already closed attempt keeps its status."""
    if payment.status == Payment.Status.INITIATED:
        _transition(payment, new_status)
        payment.failure_reason = reason
    payment.verification_response = response
    payment.save()
    return payment, payment.status.lower()


@transaction.atomic
def verify_payment(payment_id, *, esewa_data=None):
    """Verify with the gateway and update state. Returns (payment, outcome)."""
    payment = Payment.objects.select_for_update().select_related("booking").get(pk=payment_id)
    if payment.status == Payment.Status.SUCCESS:
        return payment, "already_confirmed"
    if payment.status == Payment.Status.REFUNDED:
        return payment, "refunded"

    if payment.gateway == Payment.Gateway.ESEWA:
        if esewa_data:
            cb = gateways.esewa_decode_callback(esewa_data)  # signature gate; decision below uses the status API
            if cb.get("transaction_uuid") != payment.reference:
                raise PaymentRejected("Callback does not match this payment.")
        res = gateways.esewa_status(payment)
        status = str(res.get("status", "")).upper()
        if status == "COMPLETE":
            ok = (
                Decimal(str(res.get("total_amount", "0"))) == payment.amount
                and (res.get("transaction_uuid") in (None, payment.reference))
                and (res.get("product_code") in (None, settings.ESEWA_PRODUCT_CODE))
            )
            if not ok:
                return _close(payment, Payment.Status.FAILED, res, "Gateway amount/reference mismatch")
            return payment, _apply_success(payment, str(res.get("ref_id") or (cb.get("transaction_code") if esewa_data else "") or ""), res)
        if status == "CANCELED":
            return _close(payment, Payment.Status.CANCELLED, res)
        return _maybe_give_up(payment, res)  # PENDING / AMBIGUOUS / NOT_FOUND: not paid (yet)

    # Khalti
    if not payment.gateway_ref:
        raise PaymentRejected("Payment has no Khalti reference.")
    res = gateways.khalti_lookup(payment.gateway_ref)
    status = res.get("status")
    if status == "Completed":
        paid_ok = int(res.get("total_amount", 0)) == int((payment.amount * 100).to_integral_value())
        if not paid_ok:
            return _close(payment, Payment.Status.FAILED, res, "Gateway amount mismatch")
        return payment, _apply_success(payment, str(res.get("transaction_id") or ""), res)
    if status in ("User canceled", "Expired"):
        return _close(payment, Payment.Status.CANCELLED if status == "User canceled" else Payment.Status.FAILED, res, status)
    return _maybe_give_up(payment, res)  # Pending / Initiated


def _maybe_give_up(payment, response):
    payment.verification_response = response
    if payment.status != Payment.Status.INITIATED:
        payment.save(update_fields=["verification_response", "updated_at"])
        return payment, payment.status.lower()
    if timezone.now() - payment.created_at > PENDING_GIVE_UP:
        payment.failure_reason = "No completed payment within the allowed time"
        _transition(payment, Payment.Status.FAILED)
        payment.save()
        return payment, "failed"
    payment.save(update_fields=["verification_response", "updated_at"])
    return payment, "pending"


def reconcile_pending(limit=200):
    """Re-verify unfinished payments (e.g. customer paid but closed the browser). Returns a summary dict."""
    now = timezone.now()
    open_attempts = Q(status=Payment.Status.INITIATED, created_at__lt=now - timedelta(minutes=2))
    late_attempts = Q(status__in=[Payment.Status.FAILED, Payment.Status.CANCELLED], created_at__gte=now - LATE_PAYMENT_WINDOW)
    qs = Payment.objects.filter(open_attempts | late_attempts).exclude(gateway=Payment.Gateway.CASH)
    summary = {}
    # "-status" puts INITIATED first so open payments are never starved by old failed ones.
    for pid in qs.order_by("-status", "-created_at").values_list("id", flat=True)[:limit]:
        try:
            _, outcome = verify_payment(pid)
        except (gateways.GatewayError, PaymentRejected) as exc:
            outcome = f"error: {exc}"
        summary[outcome] = summary.get(outcome, 0) + 1
    return summary
