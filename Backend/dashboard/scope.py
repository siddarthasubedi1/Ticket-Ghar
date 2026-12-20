"""Company scoping helpers. Every query in the dashboard goes through these, filtered by request.provider
(resolved from the caller's active membership, never from a client-supplied company id)."""
from django.db.models import Q

from bookings.models import Booking


def provider_bookings(provider):
    return Booking.objects.filter(
        Q(trip__vehicle__provider=provider)
        | Q(time_slot__activity__provider=provider)
        | Q(departure__package__provider=provider)
    )


def mask_email(email):
    name, _, domain = (email or "").partition("@")
    return f"{name[:2]}{'*' * max(len(name) - 2, 1)}@{domain}" if domain else ""


def mask_phone(phone):
    return f"{phone[:2]}{'*' * max(len(phone) - 4, 0)}{phone[-2:]}" if phone and len(phone) > 4 else (phone or "")
