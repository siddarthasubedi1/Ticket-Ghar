from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey, GenericRelation
from django.contrib.contenttypes.models import ContentType
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils.text import slugify


class Facility(models.Model):
    """A feature such as WiFi, AC, charging port, safety gear or lunch."""

    class Category(models.TextChoices):
        VEHICLE = "VEHICLE", "Bus or aircraft"
        ACTIVITY = "ACTIVITY", "Activity"
        PACKAGE = "PACKAGE", "Package"

    name = models.CharField(max_length=60)
    category = models.CharField(max_length=10, choices=Category.choices)
    icon = models.CharField(max_length=40, blank=True, help_text="Lucide icon name, e.g. wifi")

    class Meta:
        verbose_name_plural = "facilities"
        ordering = ("category", "name")
        constraints = [models.UniqueConstraint(fields=["name", "category"], name="unique_facility")]

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"


class GalleryImage(models.Model):
    """One image attached to any model (vehicle, activity, package, destination...)."""

    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveBigIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")
    class ImageType(models.TextChoices):
        GENERAL = "GENERAL", "General"
        INTERIOR = "INTERIOR", "Interior"
        EXTERIOR = "EXTERIOR", "Exterior"
        SEAT_LAYOUT = "SEAT_LAYOUT", "Seat layout"

    image = models.ImageField(upload_to="gallery/")
    image_type = models.CharField(max_length=12, choices=ImageType.choices, default=ImageType.GENERAL)
    caption = models.CharField(max_length=200, blank=True)
    alt_text = models.CharField(max_length=200, blank=True)
    is_cover = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("sort_order", "id")
        indexes = [models.Index(fields=["content_type", "object_id"])]
        constraints = [
            models.UniqueConstraint(
                fields=["content_type", "object_id"], condition=Q(is_cover=True), name="one_cover_per_object"
            )
        ]

    def __str__(self):
        return self.caption or self.image.name


class FAQ(models.Model):
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveBigIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")
    question = models.CharField(max_length=250)
    answer = models.TextField()
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name = "FAQ"
        ordering = ("sort_order", "id")
        indexes = [models.Index(fields=["content_type", "object_id"])]

    def __str__(self):
        return self.question


class Review(models.Model):
    """Customer review. Hidden until a staff member approves it."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveBigIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    title = models.CharField(max_length=120, blank=True)
    comment = models.TextField(blank=True)
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(fields=["user", "content_type", "object_id"], name="one_review_per_user_object"),
            models.CheckConstraint(condition=Q(rating__gte=1, rating__lte=5), name="review_rating_1_to_5"),
        ]

    def __str__(self):
        return f"{self.rating} stars by {self.user}"


class Destination(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    region = models.CharField(max_length=100, blank=True, help_text="Province or area, e.g. Gandaki")
    short_description = models.CharField(max_length=220)
    description = models.TextField(blank=True)
    best_time_to_visit = models.CharField(max_length=150, blank=True)
    how_to_reach = models.TextField(blank=True)
    altitude_m = models.PositiveIntegerField(blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    gallery = GenericRelation(GalleryImage)
    faqs = GenericRelation(FAQ)

    class Meta:
        ordering = ("name",)

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Airport(models.Model):
    code = models.CharField(max_length=3, unique=True, help_text="IATA code, e.g. KTM")
    name = models.CharField(max_length=120)
    city = models.CharField(max_length=100)
    destination = models.ForeignKey(Destination, on_delete=models.SET_NULL, blank=True, null=True, related_name="airports")

    class Meta:
        ordering = ("code",)

    def __str__(self):
        return f"{self.city} ({self.code})"


class CancellationRule(models.Model):
    """Refund percentage if cancelled at least N hours before departure."""

    provider = models.ForeignKey("providers.ServiceProvider", on_delete=models.CASCADE, related_name="cancellation_rules")
    hours_before = models.PositiveIntegerField()
    refund_percent = models.PositiveSmallIntegerField(validators=[MaxValueValidator(100)])

    class Meta:
        ordering = ("-hours_before",)
        constraints = [models.UniqueConstraint(fields=["provider", "hours_before"], name="unique_cancellation_rule")]

    def __str__(self):
        return f"{self.refund_percent}% refund if cancelled {self.hours_before}h before"
