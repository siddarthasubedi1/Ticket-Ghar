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
