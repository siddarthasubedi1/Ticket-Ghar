from django.core.management.base import BaseCommand

from bookings.services import release_expired_holds


class Command(BaseCommand):
    help = "Expire unpaid bookings whose seat hold has ended. Run every minute or two."

    def handle(self, *args, **options):
        self.stdout.write(f"{release_expired_holds()} bookings expired.")
