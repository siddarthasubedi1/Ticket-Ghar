from django.core.management.base import BaseCommand

from bookings.services import ensure_trip_seats
from transport.models import Trip


class Command(BaseCommand):
    help = "Create missing TripSeat rows for every trip (use once for old trips)."

    def handle(self, *args, **options):
        total = sum(ensure_trip_seats(t) for t in Trip.objects.select_related("vehicle"))
        self.stdout.write(f"{total} trip seats created.")
