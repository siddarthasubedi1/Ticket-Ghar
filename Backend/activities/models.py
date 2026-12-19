from django.contrib.contenttypes.fields import GenericRelation
from django.db import models
from django.db.models import F, Q


class Activity(models.Model):
    class Type(models.TextChoices):
        CABLE_CAR = "CABLE_CAR", "Cable Car"
        PARAGLIDING = "PARAGLIDING", "Paragliding"

    provider = models.ForeignKey(
        "providers.ServiceProvider", on_delete=models.PROTECT, related_name="activities"
    )
    name = models.CharField(max_length=200)
    activity_type = models.CharField(max_length=20, choices=Type.choices)
    location = models.CharField(max_length=200)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    duration_minutes = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)

    class Difficulty(models.TextChoices):
        EASY = "EASY", "Easy"
        MODERATE = "MODERATE", "Moderate"
        HARD = "HARD", "Challenging"

    destination = models.ForeignKey(
        "catalog.Destination", on_delete=models.SET_NULL, blank=True, null=True, related_name="activities"
    )
    description = models.TextField(blank=True)
    highlights = models.TextField(blank=True, help_text="One highlight per line")
    included = models.TextField(blank=True, help_text="One item per line")
    not_included = models.TextField(blank=True, help_text="One item per line")
    meeting_point = models.CharField(max_length=200, blank=True)
    difficulty = models.CharField(max_length=10, choices=Difficulty.choices, default=Difficulty.EASY)
    min_age = models.PositiveSmallIntegerField(blank=True, null=True)
    max_weight_kg = models.PositiveSmallIntegerField(blank=True, null=True)
    safety_info = models.TextField(blank=True)
    facilities = models.ManyToManyField(
        "catalog.Facility", blank=True, related_name="activities", limit_choices_to={"category": "ACTIVITY"}
    )
    gallery = GenericRelation("catalog.GalleryImage")
    faqs = GenericRelation("catalog.FAQ")
    reviews = GenericRelation("catalog.Review")

    class Meta:
        verbose_name_plural = "activities"

    def __str__(self):
        return self.name


class TimeSlot(models.Model):
    activity = models.ForeignKey(
        Activity, on_delete=models.CASCADE, related_name="time_slots"
    )
    starts_at = models.DateTimeField()
    capacity = models.PositiveIntegerField()
    booked_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("starts_at",)
        constraints = [
            models.UniqueConstraint(
                fields=["activity", "starts_at"], name="unique_activity_slot"
            ),
            models.CheckConstraint(
                condition=Q(booked_count__lte=F("capacity")), name="slot_not_overbooked"
            ),
        ]

    def __str__(self):
        return f"{self.activity} at {self.starts_at:%Y-%m-%d %H:%M}"
