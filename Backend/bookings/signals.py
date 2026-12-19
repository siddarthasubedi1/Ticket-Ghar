from django.db.models.signals import post_save
from django.dispatch import receiver

from transport.models import Trip

from .services import ensure_trip_seats


@receiver(post_save, sender=Trip)
def create_trip_seats(sender, instance, created, **kwargs):
    if created:
        ensure_trip_seats(instance)
