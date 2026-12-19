from django.db import transaction
from django.utils import timezone

from .models import Booking, TripSeat


def ensure_trip_seats(trip):
    """Create one TripSeat per vehicle seat. Returns how many were new."""
    missing = list(trip.vehicle.seats.exclude(trip_seats__trip=trip))
    TripSeat.objects.bulk_create([TripSeat(trip=trip, seat=s) for s in missing], ignore_conflicts=True)
    return len(missing)


def free_seats(booking_ids):
    TripSeat.objects.filter(booking_id__in=booking_ids).update(
        status=TripSeat.Status.AVAILABLE, booking=None, held_until=None
    )


@transaction.atomic
def release_expired_holds():
    """Expire unpaid bookings whose hold ended and free their seats."""
    ids = list(
        Booking.objects.select_for_update()
        .filter(status=Booking.Status.PENDING, expires_at__lte=timezone.now())
        .values_list("id", flat=True)
    )
    free_seats(ids)
    Booking.objects.filter(id__in=ids).update(status=Booking.Status.EXPIRED)
    return len(ids)


def cancel_booking(booking):
    booking.status = Booking.Status.CANCELLED
    booking.save(update_fields=["status", "updated_at"])
    free_seats([booking.id])
