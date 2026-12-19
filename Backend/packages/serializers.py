from rest_framework import serializers

from catalog.serializers import (FAQSerializer, GalleryImageSerializer, RatedModelSerializer, approved_reviews,
                                 cover_url, lines)

from .models import Departure, ItineraryDay, Package


class DepartureSerializer(serializers.ModelSerializer):
    seats_left = serializers.SerializerMethodField()

    class Meta:
        model = Departure
        fields = ["id", "start_date", "capacity", "seats_left"]

    def get_seats_left(self, obj):
        return obj.capacity - obj.booked_count


class ItineraryDaySerializer(serializers.ModelSerializer):
    class Meta:
        model = ItineraryDay
        fields = ["day_number", "title", "description", "meals", "accommodation"]


class PackageSerializer(RatedModelSerializer):
    operator = serializers.CharField(source="provider.name")
    cover = serializers.SerializerMethodField()
    destinations = serializers.StringRelatedField(many=True)
    departures = DepartureSerializer(many=True, read_only=True)

    class Meta:
        model = Package
        fields = ["id", "title", "summary", "days", "price", "difficulty", "operator", "destinations",
                  "cover", "rating_avg", "rating_count", "departures"]

    def get_cover(self, obj):
        request = self.context.get("request")
        return cover_url(obj, request) or (request.build_absolute_uri(obj.image.url) if obj.image and request else None)


class PackageDetailSerializer(PackageSerializer):
    highlights = serializers.SerializerMethodField()
    inclusions = serializers.SerializerMethodField()
    exclusions = serializers.SerializerMethodField()
    itinerary = ItineraryDaySerializer(many=True, read_only=True)
    images = GalleryImageSerializer(source="gallery", many=True, read_only=True)
    faqs = FAQSerializer(many=True, read_only=True)
    reviews = serializers.SerializerMethodField()

    class Meta(PackageSerializer.Meta):
        fields = PackageSerializer.Meta.fields + [
            "description", "max_group_size", "highlights", "inclusions", "exclusions",
            "itinerary", "images", "faqs", "reviews",
        ]

    def get_highlights(self, obj):
        return lines(obj.highlights)

    def get_inclusions(self, obj):
        return lines(obj.inclusions)

    def get_exclusions(self, obj):
        return lines(obj.exclusions)

    def get_reviews(self, obj):
        return approved_reviews(obj)
