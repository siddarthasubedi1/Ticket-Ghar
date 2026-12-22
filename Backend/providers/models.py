from django.conf import settings
from django.contrib.contenttypes.fields import GenericRelation
from django.core.files.storage import FileSystemStorage
from django.db import models
from django.db.models import Q
from django.utils import timezone

from .validators import validate_document
from django.utils.text import slugify

private_storage = FileSystemStorage(location=str(settings.PRIVATE_MEDIA_ROOT))


class Amenity(models.Model):
    name = models.CharField(
        max_length=100,
        blank=True,
        help_text="Shown to people, for example: WiFi, Charging port",
    )
    code = models.CharField(
        max_length=50,
        unique=True,
        blank=True,
        help_text="Short unique code. Leave empty to generate it from the name.",
    )

    class Meta:
        ordering = ("name", "code")
        verbose_name_plural = "amenities"

    def save(self, *args, **kwargs):
        if not self.code and self.name:
            self.code = slugify(self.name).replace("-", "_").upper()
        if not self.name and self.code:
            self.name = self.code.replace("_", " ").title()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name or self.code


class ServiceProvider(models.Model):
    class ProviderType(models.TextChoices):
        BUS = "BUS", "Bus"
        FLIGHT = "FLIGHT", "Flight"
        CABLE_CAR = "CABLE_CAR", "Cable Car"
        PARAGLIDING = "PARAGLIDING", "Paragliding"
        ADVENTURE = "ADVENTURE", "Adventure & Activities"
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
    cover_image = models.ImageField(
        upload_to="providers/covers/", blank=True, null=True
    )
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
    operating_locations = models.TextField(
        blank=True,
        help_text="Cities / regions where the company operates, one per line",
    )
    is_verified = models.BooleanField(
        default=False, help_text="Documents checked by the platform team"
    )
    verified_at = models.DateTimeField(blank=True, null=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_providers",
    )
    approved_at = models.DateTimeField(blank=True, null=True)
    status_note = models.CharField(
        max_length=255, blank=True, help_text="Reason for rejection or suspension"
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

    designation = models.CharField(
        max_length=100, blank=True, help_text="e.g. Managing Director"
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


class ProviderDocument(models.Model):
    """Verification / identity documents. Stored outside MEDIA_ROOT; served only to authorised staff."""

    class DocType(models.TextChoices):
        REGISTRATION = "REGISTRATION", "Company registration certificate"
        PAN_VAT = "PAN_VAT", "PAN / VAT certificate"
        LICENSE = "LICENSE", "Operating licence / permit"
        OWNER_ID = "OWNER_ID", "Owner identity document"
        AUTHORIZATION = "AUTHORIZATION", "Authorization letter"
        OTHER = "OTHER", "Other"

    provider = models.ForeignKey(
        ServiceProvider, on_delete=models.CASCADE, related_name="documents"
    )
    doc_type = models.CharField(max_length=20, choices=DocType.choices)
    file = models.FileField(
        upload_to="provider_docs/%Y/%m/",
        storage=private_storage,
        validators=[validate_document],
    )
    note = models.CharField(max_length=200, blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.provider} - {self.get_doc_type_display()}"


class ProviderInvitation(models.Model):
    """Expiring single-use invitation that lets a new owner set their own password."""

    provider = models.ForeignKey(
        ServiceProvider, on_delete=models.CASCADE, related_name="invitations"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="provider_invitations",
    )
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(blank=True, null=True)
    revoked_at = models.DateTimeField(blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    @property
    def is_usable(self):
        return (
            not self.used_at
            and not self.revoked_at
            and self.expires_at > timezone.now()
        )

    @property
    def state(self):
        if self.used_at:
            return "used"
        if self.revoked_at:
            return "revoked"
        return "active" if self.expires_at > timezone.now() else "expired"


class OnboardingEvent(models.Model):
    """Audit trail of onboarding and status changes."""

    provider = models.ForeignKey(
        ServiceProvider, on_delete=models.CASCADE, related_name="events"
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    event = models.CharField(max_length=60)
    detail = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)


class ChangeRequest(models.Model):
    """Something a company wants to add. Created for real only when an admin approves it."""

    provider = models.ForeignKey(
        ServiceProvider, on_delete=models.CASCADE, related_name="change_requests"
    )
    requested_by = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL, null=True
    )
    kind = models.CharField(
        max_length=10,
        choices=[
            (k, k.title())
            for k in (
                "VEHICLE",
                "ROUTE",
                "TRIP",
                "ACTIVITY",
                "SLOT",
                "PACKAGE",
                "DEPARTURE",
            )
        ],
    )
    data = models.JSONField()
    status = models.CharField(
        max_length=8,
        default="PENDING",
        choices=[(k, k.title()) for k in ("PENDING", "APPROVED", "REJECTED")],
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.get_kind_display()} request from {self.provider}"
