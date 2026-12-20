from django.core.management.base import BaseCommand

from payments.services import reconcile_pending


class Command(BaseCommand):
    help = "Re-verify unfinished payments with eSewa/Khalti and expire stale holds. Run every few minutes."

    def handle(self, *args, **options):
        from bookings.services import release_expired_holds

        self.stdout.write(f"payments: {reconcile_pending()}")
        self.stdout.write(f"holds expired: {release_expired_holds()}")
