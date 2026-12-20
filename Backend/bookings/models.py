import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from accounts.validators import phone_validator


def booking_code():
    return "TG-" + uuid.uuid4().hex[:10].upper()


class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending payment"
        CONFIRMED = "CONFIRMED", "Confirmed"
        CANCELLED = "CANCELLED", "Cancelled"
        EXPIRED = "EXPIRED", "Expired"

    code = models.CharField(
        max_length=20, unique=True, default=booking_code, editable=False
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="bookings"
    )

    # Fill exactly one of these three.
    trip = models.ForeignKey(
        "transport.Trip",
        on_delete=models.PROTECT,
        blank=True,
        null=True,
        related_name="bookings",
    )
    time_slot = models.ForeignKey(
        "activities.TimeSlot",
        on_delete=models.PROTECT,
        blank=True,
        null=True,
        related_name="bookings",
    )
    departure = models.ForeignKey(
        "packages.Departure",
        on_delete=models.PROTECT,
        blank=True,
        null=True,
        related_name="bookings",
    )

    quantity = models.PositiveIntegerField(default=1)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.PENDING
    )
    expires_at = models.DateTimeField(blank=True, null=True)
    confirmed_at = models.DateTimeField(blank=True, null=True)
    cancelled_at = models.DateTimeField(blank=True, null=True)
    cancel_reason = models.CharField(max_length=255, blank=True)
    # Contact for ticket delivery; defaults to the account email/phone.
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=10, blank=True, validators=[phone_validator])
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=["status", "expires_at"]),
            models.Index(fields=["user", "status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        trip__isnull=False,
                        time_slot__isnull=True,
                        departure__isnull=True,
                    )
                    | Q(
                        trip__isnull=True,
                        time_slot__isnull=False,
                        departure__isnull=True,
                    )
                    | Q(
                        trip__isnull=True,
                        time_slot__isnull=True,
                        departure__isnull=False,
                    )
                ),
                name="booking_has_one_target",
            ),
            models.CheckConstraint(
                condition=Q(quantity__gt=0), name="booking_quantity_positive"
            ),
        ]

    # ---- helpers -------------------------------------------------------------
    @property
    def target(self):
        return self.trip or self.time_slot or self.departure

    @property
    def provider(self):
        if self.trip_id:
            return self.trip.vehicle.provider
        if self.time_slot_id:
            return self.time_slot.activity.provider
        return self.departure.package.provider

    @property
    def kind(self):
        if self.trip_id:
            return "TRIP"
        return "ACTIVITY" if self.time_slot_id else "PACKAGE"

    def __str__(self):
        return self.code


class TripSeat(models.Model):
    class Status(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        HELD = "HELD", "Held"
        BOOKED = "BOOKED", "Booked"
        BLOCKED = "BLOCKED", "Blocked by operator"

    trip = models.ForeignKey(
        "transport.Trip", on_delete=models.CASCADE, related_name="trip_seats"
    )
    seat = models.ForeignKey(
        "transport.Seat", on_delete=models.PROTECT, related_name="trip_seats"
    )
    booking = models.ForeignKey(
        Booking,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="trip_seats",
    )
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.AVAILABLE
    )
    held_until = models.DateTimeField(blank=True, null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["trip", "seat"], name="unique_trip_seat")
        ]

    def clean(self):
        if (
            self.trip_id
            and self.seat_id
            and self.seat.vehicle_id != self.trip.vehicle_id
        ):
            raise ValidationError("This seat is not on the trip's vehicle.")

    def __str__(self):
        return f"{self.trip} - {self.seat.seat_number}"


class Passenger(models.Model):
    booking = models.ForeignKey(
        Booking, on_delete=models.CASCADE, related_name="passengers"
    )
    trip_seat = models.ForeignKey(
        TripSeat,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="passengers",
    )
    weight_kg = models.PositiveSmallIntegerField(blank=True, null=True)
    name = models.CharField(max_length=150)
    age = models.PositiveSmallIntegerField()
    gender = models.CharField(
        max_length=1, choices=[("M", "Male"), ("F", "Female"), ("O", "Other")]
    )
    phone = models.CharField(max_length=10, blank=True, validators=[phone_validator])

    def __str__(self):
        return self.name
