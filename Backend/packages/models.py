from django.contrib.contenttypes.fields import GenericRelation
from django.db import models
from django.db.models import F, Q


class Package(models.Model):
    provider = models.ForeignKey(
        "providers.ServiceProvider", on_delete=models.PROTECT, related_name="packages"
    )
    title = models.CharField(max_length=200)
    description = models.TextField()
    days = models.PositiveSmallIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image = models.ImageField(upload_to="packages/", blank=True, null=True)
    is_active = models.BooleanField(default=True)

    class Difficulty(models.TextChoices):
        EASY = "EASY", "Easy"
        MODERATE = "MODERATE", "Moderate"
        HARD = "HARD", "Challenging"

    summary = models.CharField(max_length=300, blank=True)
    destinations = models.ManyToManyField("catalog.Destination", blank=True, related_name="packages")
    difficulty = models.CharField(max_length=10, choices=Difficulty.choices, default=Difficulty.EASY)
    max_group_size = models.PositiveSmallIntegerField(blank=True, null=True)
    highlights = models.TextField(blank=True, help_text="One highlight per line")
    inclusions = models.TextField(blank=True, help_text="One item per line")
    exclusions = models.TextField(blank=True, help_text="One item per line")
    gallery = GenericRelation("catalog.GalleryImage")
    faqs = GenericRelation("catalog.FAQ")
    reviews = GenericRelation("catalog.Review")

    def __str__(self):
        return self.title


class Departure(models.Model):
    package = models.ForeignKey(
        Package, on_delete=models.CASCADE, related_name="departures"
    )
    start_date = models.DateField()
    capacity = models.PositiveIntegerField()
    booked_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("start_date",)
        constraints = [
            models.UniqueConstraint(
                fields=["package", "start_date"], name="unique_package_date"
            ),
            models.CheckConstraint(
                condition=Q(booked_count__lte=F("capacity")),
                name="departure_not_overbooked",
            ),
        ]

    def __str__(self):
        return f"{self.package} on {self.start_date}"


class ItineraryDay(models.Model):
    package = models.ForeignKey(Package, on_delete=models.CASCADE, related_name="itinerary")
    day_number = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=150)
    description = models.TextField()
    meals = models.CharField(max_length=100, blank=True, help_text="e.g. Breakfast, Dinner")
    accommodation = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ("day_number",)
        constraints = [models.UniqueConstraint(fields=["package", "day_number"], name="unique_itinerary_day")]

    def __str__(self):
        return f"Day {self.day_number}: {self.title}"
