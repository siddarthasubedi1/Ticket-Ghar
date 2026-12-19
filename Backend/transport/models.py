from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import F, Q


class Route(models.Model):
    class Mode(models.TextChoices):
        BUS = "BUS", "Bus"
        FLIGHT = "FLIGHT", "Flight"

    origin = models.CharField(max_length=100)
    destination = models.CharField(max_length=100)
    mode = models.CharField(max_length=10, choices=Mode.choices)
    distance_km = models.PositiveIntegerField(blank=True, null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["origin", "destination", "mode"], name="unique_route"
            ),
            models.CheckConstraint(
                condition=~Q(origin=F("destination")), name="route_ends_differ"
            ),
        ]

    def __str__(self):
        return f"{self.origin} to {self.destination} ({self.get_mode_display()})"


class Vehicle(models.Model):
    provider = models.ForeignKey(
        "providers.ServiceProvider", on_delete=models.PROTECT, related_name="vehicles"
    )
    number = models.CharField(max_length=30, unique=True)
    vehicle_type = models.CharField(max_length=50)
    total_seats = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.number


class Seat(models.Model):
    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name="seats")
    seat_number = models.CharField(max_length=10)
    row = models.PositiveSmallIntegerField()
    column = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ("row", "column")
        constraints = [
            models.UniqueConstraint(
                fields=["vehicle", "seat_number"], name="unique_seat_per_vehicle"
            )
        ]

    def __str__(self):
        return f"{self.vehicle} - {self.seat_number}"


class Trip(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Scheduled"
        DEPARTED = "DEPARTED", "Departed"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    route = models.ForeignKey(Route, on_delete=models.PROTECT, related_name="trips")
    vehicle = models.ForeignKey(Vehicle, on_delete=models.PROTECT, related_name="trips")
    departure_at = models.DateTimeField()
    arrival_at = models.DateTimeField()
    fare = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.SCHEDULED
    )

    class Meta:
        ordering = ("departure_at",)
        constraints = [
            models.CheckConstraint(
                condition=Q(arrival_at__gt=F("departure_at")),
                name="trip_arrives_after_departure",
            )
        ]

    def clean(self):
        if self.route_id and self.vehicle_id:
            if self.vehicle.provider.provider_type != self.route.mode:
                raise ValidationError(
                    "The vehicle's provider doesn't match the route mode."
                )

    def save(self, *args, **kwargs):
        self.clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.route} at {self.departure_at:%Y-%m-%d %H:%M}"
