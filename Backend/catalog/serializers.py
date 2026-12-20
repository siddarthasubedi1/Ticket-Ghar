from django.db.models import Avg, Count, Q
from rest_framework import serializers

from .models import FAQ, Destination, Facility, GalleryImage, Review


def lines(text):
    """Turn a one-item-per-line text field into a list."""
    return [line.strip() for line in text.splitlines() if line.strip()]


def with_rating(queryset):
    """Add rating_avg and rating_count (approved reviews only) to a queryset."""
    ok = Q(reviews__is_approved=True)
    return queryset.annotate(
        rating_avg=Avg("reviews__rating", filter=ok),
        rating_count=Count("reviews", filter=ok, distinct=True),
    )


def cover_url(obj, request):
    """Cover image URL. Use prefetch_related('gallery') to avoid extra queries."""
    images = list(obj.gallery.all())
    cover = next((i for i in images if i.is_cover), images[0] if images else None)
    if not cover:
        return None
    return request.build_absolute_uri(cover.image.url) if request else cover.image.url


class GalleryImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = GalleryImage
        fields = ["id", "image", "image_type", "caption", "alt_text", "is_cover"]


class FacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Facility
        fields = ["name", "icon"]


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ["question", "answer"]


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ["author", "rating", "title", "comment", "created_at"]

    def get_author(self, obj):
        last = obj.user.last_name[:1]
        return f"{obj.user.first_name} {last}.".strip()


class RatedModelSerializer(serializers.ModelSerializer):
    rating_avg = serializers.SerializerMethodField()
    rating_count = serializers.SerializerMethodField()

    def get_rating_avg(self, obj):
        value = getattr(obj, "rating_avg", None)
        return round(value, 1) if value else None

    def get_rating_count(self, obj):
        return getattr(obj, "rating_count", 0)


def approved_reviews(obj, limit=10):
    return ReviewSerializer(obj.reviews.filter(is_approved=True).select_related("user")[:limit], many=True).data


class DestinationListSerializer(serializers.ModelSerializer):
    cover = serializers.SerializerMethodField()

    class Meta:
        model = Destination
        fields = ["id", "name", "slug", "region", "short_description", "is_featured", "cover"]

    def get_cover(self, obj):
        return cover_url(obj, self.context.get("request"))


class DestinationDetailSerializer(DestinationListSerializer):
    images = GalleryImageSerializer(source="gallery", many=True, read_only=True)
    faqs = FAQSerializer(many=True, read_only=True)
    activities = serializers.SerializerMethodField()
    packages = serializers.SerializerMethodField()

    class Meta(DestinationListSerializer.Meta):
        fields = DestinationListSerializer.Meta.fields + [
            "description", "best_time_to_visit", "how_to_reach", "altitude_m",
            "latitude", "longitude", "images", "faqs", "activities", "packages",
        ]

    def get_activities(self, obj):
        return list(obj.activities.filter(is_active=True, provider__status="APPROVED").values("id", "name", "activity_type", "price"))

    def get_packages(self, obj):
        return list(obj.packages.filter(is_active=True, provider__status="APPROVED").values("id", "title", "days", "price"))


class ReviewCreateSerializer(serializers.Serializer):
    target = serializers.ChoiceField(choices=["activity", "package", "provider"])
    id = serializers.IntegerField()
    rating = serializers.IntegerField(min_value=1, max_value=5)
    title = serializers.CharField(max_length=120, required=False, allow_blank=True)
    comment = serializers.CharField(required=False, allow_blank=True, max_length=2000)
