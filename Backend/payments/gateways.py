"""eSewa ePay v2 and Khalti ePayment v2 clients.

Both gateways only redirect the *browser* back to us, so a return URL proves nothing.
Every success decision here comes from a server-to-server call to the gateway's own status/lookup API.
"""
import base64
import hashlib
import hmac
import json
import logging
from decimal import Decimal

import requests
from django.conf import settings

log = logging.getLogger("payments")
TIMEOUT = 15


class GatewayError(Exception):
    """The gateway could not be reached or answered with something unusable. Payment state must not change."""


def _fmt(amount):
    return f"{Decimal(amount):.2f}"


# ------------------------------------------------------------------- eSewa v2
ESEWA = {
    True: {
        "form": "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
        "status": "https://rc.esewa.com.np/api/epay/transaction/status/",
    },
    False: {
        "form": "https://epay.esewa.com.np/api/epay/main/v2/form",
        "status": "https://epay.esewa.com.np/api/epay/transaction/status/",
    },
}


def esewa_signature(message):
    digest = hmac.new(settings.ESEWA_SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
    return base64.b64encode(digest).decode()


def esewa_form(payment, return_base):
    if not (settings.ESEWA_PRODUCT_CODE and settings.ESEWA_SECRET_KEY):
        raise GatewayError("eSewa is not configured.")
    total = _fmt(payment.amount)
    msg = f"total_amount={total},transaction_uuid={payment.reference},product_code={settings.ESEWA_PRODUCT_CODE}"
    return {
        "action": ESEWA[settings.PAYMENT_SANDBOX]["form"],
        "method": "POST",
        "fields": {
            "amount": total,
            "tax_amount": "0",
            "total_amount": total,
            "transaction_uuid": payment.reference,
            "product_code": settings.ESEWA_PRODUCT_CODE,
            "product_service_charge": "0",
            "product_delivery_charge": "0",
            "success_url": f"{return_base}/payment/result/{payment.reference}",
            "failure_url": f"{return_base}/payment/result/{payment.reference}?failed=1",
            "signed_field_names": "total_amount,transaction_uuid,product_code",
            "signature": esewa_signature(msg),
        },
    }


def esewa_decode_callback(data_b64):
    """Decode the ?data= callback and check its signature covers status, amount, uuid and product code."""
    try:
        decoded = json.loads(base64.b64decode(data_b64 + "=" * (-len(data_b64) % 4)))
    except Exception as exc:
        raise GatewayError("Unreadable eSewa callback.") from exc
    names = [n for n in str(decoded.get("signed_field_names", "")).split(",") if n]
    required = {"transaction_code", "status", "total_amount", "transaction_uuid", "product_code"}
    if not required.issubset(names):
        raise GatewayError("eSewa callback does not sign the required fields.")
    msg = ",".join(f"{n}={decoded.get(n, '')}" for n in names)
    if not hmac.compare_digest(esewa_signature(msg), str(decoded.get("signature", ""))):
        raise GatewayError("eSewa callback signature mismatch.")
    return decoded


def esewa_status(payment):
    """Ask eSewa for the transaction status. Returns the JSON dict (status COMPLETE, PENDING, NOT_FOUND ...)."""
    try:
        r = requests.get(
            ESEWA[settings.PAYMENT_SANDBOX]["status"],
            params={
                "product_code": settings.ESEWA_PRODUCT_CODE,
                "total_amount": _fmt(payment.amount),
                "transaction_uuid": payment.reference,
            },
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        return r.json()
    except (requests.RequestException, ValueError) as exc:
        raise GatewayError(f"eSewa status check failed: {exc}") from exc


# ------------------------------------------------------------------- Khalti v2
def _khalti_base():
    return "https://dev.khalti.com" if settings.PAYMENT_SANDBOX else "https://khalti.com"


def _khalti_headers():
    if not settings.KHALTI_SECRET_KEY:
        raise GatewayError("Khalti is not configured.")
    return {"Authorization": f"Key {settings.KHALTI_SECRET_KEY}", "Content-Type": "application/json"}


def khalti_initiate(payment, booking, return_base):
    user = booking.user
    body = {
        "return_url": f"{return_base}/payment/result/{payment.reference}",
        "website_url": settings.FRONTEND_BASE_URL,
        "amount": int((Decimal(payment.amount) * 100).to_integral_value()),  # paisa
        "purchase_order_id": payment.reference,
        "purchase_order_name": f"TicketGhar booking {booking.code}",
        "customer_info": {
            "name": f"{user.first_name} {user.last_name}".strip() or "Customer",
            "email": booking.contact_email or user.email,
            "phone": (booking.contact_phone or user.phone or "9800000000"),
        },
    }
    try:
        r = requests.post(f"{_khalti_base()}/api/v2/epayment/initiate/", json=body, headers=_khalti_headers(), timeout=TIMEOUT)
        data = r.json()
    except (requests.RequestException, ValueError) as exc:
        raise GatewayError(f"Khalti initiation failed: {exc}") from exc
    if r.status_code != 200 or "pidx" not in data:
        log.warning("khalti initiate rejected: %s", {k: v for k, v in data.items() if k != "key"})
        raise GatewayError("Khalti rejected the payment request.")
    return {"pidx": data["pidx"], "payment_url": data["payment_url"]}


def khalti_lookup(pidx):
    try:
        r = requests.post(f"{_khalti_base()}/api/v2/epayment/lookup/", json={"pidx": pidx}, headers=_khalti_headers(), timeout=TIMEOUT)
        data = r.json()
    except (requests.RequestException, ValueError) as exc:
        raise GatewayError(f"Khalti lookup failed: {exc}") from exc
    if r.status_code != 200:
        raise GatewayError("Khalti lookup was rejected.")
    return data
