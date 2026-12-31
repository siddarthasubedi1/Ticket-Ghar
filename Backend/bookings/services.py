"""Booking state machine and capacity logic.

Booking states:  PENDING -> CONFIRMED | CANCELLED | EXPIRED
                 EXPIRED -> CONFIRMED only through confirm_booking() when a verified payment
                 arrives late and the seats/capacity can still be re-reserved (otherwise a refund is raised).
                 CONFIRMED -> CANCELLED (cancel_booking, with refund per CancellationRule).
Every transition happens inside a transaction with the booking row locked.
"""
import logging
from datetime import datetime, time, timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.core import signing
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from activities.models import TimeSlot
from packages.models import Departure

from .models import Booking, Passenger, TripSeat

log = logging.getLogger("payments")

TICKET_SALT = "ticketghar.ticket"


# ---------------------------------------------------------------- seat helpers
def ensure_trip_seats(trip):
    """Create one TripSeat per vehicle seat. Returns how many were new."""
    missing = list(trip.vehicle.seats.exclude(trip_seats__trip=trip))
    TripSeat.objects.bulk_create([TripSeat(trip=trip, seat=s) for s in missing], ignore_conflicts=True)
    return len(missing)


def free_seats(booking_ids):
    TripSeat.objects.filter(booking_id__in=booking_ids).update(
        status=TripSeat.Status.AVAILABLE, booking=None, held_until=None
    )


def release_capacity(booking):
    """Give activity-slot / package-departure capacity back (booking row must be locked by caller)."""
    if booking.time_slot_id:
        TimeSlot.objects.filter(pk=booking.time_slot_id).update(booked_count=F("booked_count") - booking.quantity)
    elif booking.departure_id:
        Departure.objects.filter(pk=booking.departure_id).update(booked_count=F("booked_count") - booking.quantity)


@transaction.atomic
def release_expired_holds():
    """Expire unpaid bookings whose hold ended; free seats or capacity. Safe to run repeatedly (cron)."""
    bookings = list(
        Booking.objects.select_for_update()
        .filter(status=Booking.Status.PENDING, expires_at__lte=timezone.now())
    )
    for b in bookings:
        if b.trip_id:
            free_seats([b.id])
        else:
            release_capacity(b)
        b.status = Booking.Status.EXPIRED
        b.save(update_fields=["status", "updated_at"])
    return len(bookings)


# ---------------------------------------------------------------- holds
def hold_expiry():
    return timezone.now() + timedelta(minutes=settings.SEAT_HOLD_MINUTES)


def lock_capacity(model, pk):
    return model.objects.select_for_update().get(pk=pk)


@transaction.atomic
def hold_capacity(user, *, time_slot=None, departure=None, quantity, passengers, contact_email="", contact_phone=""):
    """Reserve `quantity` places on an activity slot or package departure (no numbered seats)."""
    release_expired_holds()
    target = lock_capacity(TimeSlot, time_slot.pk) if time_slot else lock_capacity(Departure, departure.pk)
    if target.capacity - target.booked_count < quantity:
        remaining = max(target.capacity - target.booked_count, 0)
        raise ValueError(f"Only {remaining} place(s) left for this date.")
    expires_at = hold_expiry()
    unit = (time_slot.activity.price if time_slot else departure.package.price)
    booking = Booking.objects.create(
        user=user,
        time_slot=time_slot,
        departure=departure,
        quantity=quantity,
        total_amount=unit * quantity,
        expires_at=expires_at,
        contact_email=contact_email or user.email,
        contact_phone=contact_phone or user.phone,
    )
    type(target).objects.filter(pk=target.pk).update(booked_count=F("booked_count") + quantity)
    Passenger.objects.bulk_create([Passenger(booking=booking, **p) for p in passengers])
    return booking


# ---------------------------------------------------------------- tickets
def make_ticket_token(booking):
    return signing.dumps({"c": booking.code}, salt=TICKET_SALT + settings.TICKET_QR_SALT, compress=False)


def read_ticket_token(token):
    data = signing.loads(token, salt=TICKET_SALT + settings.TICKET_QR_SALT)
    return Booking.objects.select_related("user").get(code=data["c"])


# ---------------------------------------------------------------- confirmation
def _reacquire(booking):
    """Try to take back seats/capacity for a late-paid booking. Returns True on success."""
    if booking.trip_id:
        seat_ids = list(booking.passengers.exclude(trip_seat=None).values_list("trip_seat_id", flat=True))
        if not seat_ids or booking.trip.status != "SCHEDULED" or booking.trip.departure_at <= timezone.now():
            return False
        seats = list(TripSeat.objects.select_for_update().filter(id__in=seat_ids).order_by("id"))
        if len(seats) != len(seat_ids) or any(s.status != TripSeat.Status.AVAILABLE for s in seats):
            return False
        TripSeat.objects.filter(id__in=seat_ids).update(status=TripSeat.Status.HELD, booking=booking)
        return True
    if departure_time(booking) <= timezone.now():
        return False
    target = lock_capacity(TimeSlot, booking.time_slot_id) if booking.time_slot_id else lock_capacity(Departure, booking.departure_id)
    if target.capacity - target.booked_count < booking.quantity:
        return False
    type(target).objects.filter(pk=target.pk).update(booked_count=F("booked_count") + booking.quantity)
    return True


@transaction.atomic
def confirm_booking(booking_id):
    """Mark a booking confirmed after a *verified* payment. Idempotent.

    Returns (booking, outcome) where outcome is 'confirmed', 'already_confirmed' or 'needs_refund'.
    """
    booking = Booking.objects.select_for_update(of=("self",)).select_related("trip__vehicle", "user").get(pk=booking_id)
    if booking.status == Booking.Status.CONFIRMED:
        return booking, "already_confirmed"
    if booking.status == Booking.Status.CANCELLED:
        return booking, "needs_refund"  # never revive something the customer or operator cancelled
    if booking.status == Booking.Status.EXPIRED:
        if not _reacquire(booking):
            return booking, "needs_refund"
    # Seats: recheck they are still ours, then book them.
    if booking.trip_id:
        held = TripSeat.objects.select_for_update().filter(booking=booking)
        expected = booking.passengers.exclude(trip_seat=None).count()
        if held.count() != expected or any(s.status not in (TripSeat.Status.HELD, TripSeat.Status.BOOKED) for s in held):
            return booking, "needs_refund"
        held.update(status=TripSeat.Status.BOOKED, held_until=None)
    booking.status = Booking.Status.CONFIRMED
    booking.confirmed_at = timezone.now()
    booking.expires_at = None
    booking.cancel_reason = ""
    booking.save(update_fields=["status", "confirmed_at", "expires_at", "cancel_reason", "updated_at"])
    return booking, "confirmed"


# ---------------------------------------------------------------- cancellation & refunds
def departure_time(booking):
    if booking.trip_id:
        return booking.trip.departure_at
    if booking.time_slot_id:
        return booking.time_slot.starts_at
    return timezone.make_aware(datetime.combine(booking.departure.start_date, time(0, 0)))


def refund_percent_for(booking, now=None):
    """Highest-threshold CancellationRule satisfied by the time left before departure (0 if none)."""
    now = now or timezone.now()
    hours_left = (departure_time(booking) - now).total_seconds() / 3600
    rule = (
        booking.provider.cancellation_rules.filter(hours_before__lte=hours_left)
        .order_by("-hours_before")
        .first()
    )
    return rule.refund_percent if rule else 0


@transaction.atomic
def cancel_booking(booking, *, by=None, reason="Cancelled by customer", by_operator=False):
    """Cancel a PENDING or CONFIRMED booking. Returns the Refund created (or None).

    Confirmed + paid bookings get a REQUESTED Refund sized by the provider's CancellationRule.
    """
    from payments.models import Payment, Refund

    booking = Booking.objects.select_for_update(of=("self",)).select_related("trip__vehicle__provider").get(pk=booking.pk)
    if booking.status not in (Booking.Status.PENDING, Booking.Status.CONFIRMED):
        raise ValueError("This booking can't be cancelled.")
    was_confirmed = booking.status == Booking.Status.CONFIRMED
    if was_confirmed and not by_operator and departure_time(booking) <= timezone.now():
        raise ValueError("This booking has already started and can't be cancelled.")
    percent = refund_percent_for(booking) if was_confirmed and not by_operator else 100
    booking.status = Booking.Status.CANCELLED
    booking.cancelled_at = timezone.now()
    booking.cancel_reason = reason[:255]
    booking.save(update_fields=["status", "cancelled_at", "cancel_reason", "updated_at"])
    if booking.trip_id:
        free_seats([booking.id])
    else:
        release_capacity(booking)
    # Cash that was never collected must not stay "due".
    Payment.objects.filter(booking=booking, gateway=Payment.Gateway.CASH, status=Payment.Status.INITIATED).update(
        status=Payment.Status.CANCELLED, failure_reason="Booking cancelled"
    )
    refund = None
    if was_confirmed:
        payment = (
            Payment.objects.select_for_update()
            .filter(booking=booking, status=Payment.Status.SUCCESS)
            .order_by("-paid_at")
            .first()
        )
        if payment and percent > 0:
            amount = (payment.amount * percent / Decimal(100)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            refund = Refund.objects.create(
                payment=payment, amount=amount, percent=percent, reason=reason, requested_by=by
            )
    return refund


@transaction.atomic
def cancel_trip_bookings(trip):
    """The operator cancelled a trip: cancel every live booking with a full refund. Safe to run again."""
    live = Booking.objects.filter(trip=trip, status__in=[Booking.Status.PENDING, Booking.Status.CONFIRMED])
    count = 0
    for booking in live:
        cancel_booking(booking, reason="Trip cancelled by the operator", by_operator=True)
        if booking.contact_email:
            message = (
                f"Your TicketGhar booking {booking.code} was cancelled because the operator cancelled the trip.\n"
                "If you paid, a full refund has been requested."
            )
            transaction.on_commit(
                lambda m=message, to=booking.contact_email: send_mail("Your trip was cancelled", m, None, [to], fail_silently=True)
            )
        count += 1
    return count
