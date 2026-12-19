from django.conf import settings
from django.contrib.contenttypes.fields import GenericRelation
from django.db import models
from django.db.models import Q


class Amenity(models.Model):
    class Code(models.TextChoices):
        SLEEPER = "SLEEPER", "Sleeper"
        WASHROOM = "WASHROOM", "Washroom"
        BREAKFAST = "BREAKFAST", "Breakfast"
        WATER = "WATER", "Water"
        AC = "AC", "Air conditioning"
        OTHER = "OTHER", "Other"

    code = models.CharField(
        max_length=20,
        choices=Code.choices,
        unique=True,
    )

    class Meta:
        ordering = ("code",)

    def __str__(self):
        return self.get_code_display()


class ServiceProvider(models.Model):
    class ProviderType(models.TextChoices):
        BUS = "BUS", "Bus"
        FLIGHT = "FLIGHT", "Flight"
        CABLE_CAR = "CABLE_CAR", "Cable Car"
        PARAGLIDING = "PARAGLIDING", "Paragliding"
        TRAVEL_AGENCY = "TRAVEL_AGENCY", "Travel Agency"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        SUSPENDED = "SUSPENDED", "Suspended"

    name = models.CharField(max_length=255)

    provider_type = models.CharField(
        max_length=20,
        choices=ProviderType.choices,
    )

    registration_number = models.CharField(
        max_length=100,
        unique=True,
    )

    email = models.EmailField()
    phone = models.CharField(max_length=20)

    address = models.TextField()
    description = models.TextField(blank=True)
    tagline = models.CharField(max_length=150, blank=True)
    website = models.URLField(blank=True)
    cover_image = models.ImageField(upload_to="providers/covers/", blank=True, null=True)
    reviews = GenericRelation("catalog.Review")

    logo = models.ImageField(
        upload_to="providers/logos/",
        blank=True,
        null=True,
    )

    amenities = models.ManyToManyField(
        Amenity,
        blank=True,
        related_name="providers",
        help_text="Select all amenities this provider offers.",
    )

    other_amenity_details = models.TextField(
        blank=True,
        help_text="Describe any additional amenities.",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_providers",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class ProviderMembership(models.Model):
    class Role(models.TextChoices):
        OWNER = "OWNER", "Owner"
        MANAGER = "MANAGER", "Manager"
        STAFF = "STAFF", "Staff"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="provider_memberships",
    )

    provider = models.ForeignKey(
        ServiceProvider,
        on_delete=models.CASCADE,
        related_name="memberships",
    )

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STAFF,
    )

    is_active = models.BooleanField(default=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "provider"],
                name="unique_user_provider_membership",
            ),
            models.UniqueConstraint(
                fields=["provider"],
                condition=Q(role="OWNER", is_active=True),
                name="unique_active_provider_owner",
            ),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.provider.name} ({self.role})"
