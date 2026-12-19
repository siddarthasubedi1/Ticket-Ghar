from rest_framework import serializers

from catalog.serializers import (FacilitySerializer, FAQSerializer, GalleryImageSerializer, RatedModelSerializer,
                                 approved_reviews, cover_url, lines)

from .models import Activity, TimeSlot


class TimeSlotSerializer(serializers.ModelSerializer):
    seats_left = serializers.SerializerMethodField()

    class Meta:
        model = TimeSlot
        fields = ["id", "starts_at", "capacity", "seats_left"]

    def get_seats_left(self, obj):
        return obj.capacity - obj.booked_count


class ActivitySerializer(RatedModelSerializer):
    operator = serializers.CharField(source="provider.name")
    destination_name = serializers.CharField(source="destination.name", default=None)
    cover = serializers.SerializerMethodField()
    time_slots = TimeSlotSerializer(many=True, read_only=True)

    class Meta:
        model = Activity
        fields = ["id", "name", "activity_type", "location", "destination_name", "price", "duration_minutes",
                  "difficulty", "operator", "cover", "rating_avg", "rating_count", "time_slots"]

    def get_cover(self, obj):
        return cover_url(obj, self.context.get("request"))


class ActivityDetailSerializer(ActivitySerializer):
    highlights = serializers.SerializerMethodField()
    included = serializers.SerializerMethodField()
    not_included = serializers.SerializerMethodField()
    facilities = FacilitySerializer(many=True, read_only=True)
    images = GalleryImageSerializer(source="gallery", many=True, read_only=True)
    faqs = FAQSerializer(many=True, read_only=True)
    reviews = serializers.SerializerMethodField()

    class Meta(ActivitySerializer.Meta):
        fields = ActivitySerializer.Meta.fields + [
            "description", "highlights", "included", "not_included", "meeting_point", "min_age",
            "max_weight_kg", "safety_info", "facilities", "images", "faqs", "reviews",
        ]

    def get_highlights(self, obj):
        return lines(obj.highlights)

    def get_included(self, obj):
        return lines(obj.included)

    def get_not_included(self, obj):
        return lines(obj.not_included)

    def get_reviews(self, obj):
        return approved_reviews(obj)
