from django.contrib.contenttypes.fields import GenericRelation
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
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

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"
        MAINTENANCE = "MAINTENANCE", "Under maintenance"

    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE)
    # Seat layout used when generating seats: columns per row and where the aisle sits.
    seat_columns = models.PositiveSmallIntegerField(default=4, validators=[MinValueValidator(1), MaxValueValidator(10)])
    aisle_after = models.PositiveSmallIntegerField(
        default=2, help_text="Aisle goes after this column (0 = no aisle)", validators=[MaxValueValidator(9)]
    )
    model_name = models.CharField(max_length=100, blank=True, help_text="e.g. Tata Starbus or ATR 72")
    manufacture_year = models.PositiveSmallIntegerField(
        blank=True, null=True, validators=[MinValueValidator(1980), MaxValueValidator(2100)]
    )
    description = models.TextField(blank=True)
    facilities = models.ManyToManyField(
        "catalog.Facility", blank=True, related_name="vehicles", limit_choices_to={"category": "VEHICLE"}
    )
    gallery = GenericRelation("catalog.GalleryImage")

    def save(self, *args, **kwargs):
        # status is the source of truth; is_active stays in sync for existing filters.
        self.is_active = self.status == self.Status.ACTIVE
        super().save(*args, **kwargs)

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
    notes = models.TextField(blank=True, help_text="Shown to passengers, e.g. arrive 20 minutes early")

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


class TripStop(models.Model):
    """A boarding or dropping point on a trip."""

    class StopType(models.TextChoices):
        BOARDING = "BOARDING", "Boarding point"
        DROPPING = "DROPPING", "Dropping point"

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name="stops")
    stop_type = models.CharField(max_length=10, choices=StopType.choices)
    name = models.CharField(max_length=120)
    landmark = models.CharField(max_length=200, blank=True)
    at = models.DateTimeField()
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("at", "sort_order")

    def __str__(self):
        return f"{self.get_stop_type_display()}: {self.name}"


class FlightDetail(models.Model):
    trip = models.OneToOneField(Trip, on_delete=models.CASCADE, related_name="flight")
    flight_number = models.CharField(max_length=10)
    origin_airport = models.ForeignKey("catalog.Airport", on_delete=models.PROTECT, related_name="+")
    destination_airport = models.ForeignKey("catalog.Airport", on_delete=models.PROTECT, related_name="+")
    aircraft_model = models.CharField(max_length=60, blank=True)
    terminal = models.CharField(max_length=30, blank=True)
    checked_baggage_kg = models.PositiveSmallIntegerField(default=15)
    cabin_baggage_kg = models.PositiveSmallIntegerField(default=5)
    meal_included = models.BooleanField(default=False)
    is_refundable = models.BooleanField(default=False)

    def clean(self):
        if self.origin_airport_id and self.origin_airport_id == self.destination_airport_id:
            raise ValidationError("Origin and destination airports must differ.")

    def __str__(self):
        return f"{self.flight_number}: {self.origin_airport.code} to {self.destination_airport.code}"
