from rest_framework import serializers

from catalog.models import CancellationRule
from catalog.serializers import GalleryImageSerializer, approved_reviews, cover_url

from .models import FlightDetail, Trip, TripStop


class TripSerializer(serializers.ModelSerializer):
    origin = serializers.CharField(source="route.origin")
    destination = serializers.CharField(source="route.destination")
    operator = serializers.CharField(source="vehicle.provider.name")
    vehicle_type = serializers.CharField(source="vehicle.vehicle_type")
    vehicle_image = serializers.SerializerMethodField()
    facilities = serializers.SerializerMethodField()
    operator_rating = serializers.SerializerMethodField()
    flight_number = serializers.CharField(source="flight.flight_number", default=None)

    class Meta:
        model = Trip
        fields = ["id", "origin", "destination", "operator", "vehicle_type", "vehicle_image",
                  "facilities", "operator_rating", "flight_number", "departure_at", "arrival_at", "fare"]

    def get_vehicle_image(self, obj):
        return cover_url(obj.vehicle, self.context.get("request"))

    def get_facilities(self, obj):
        return [f.name for f in obj.vehicle.facilities.all()]

    def get_operator_rating(self, obj):
        value = getattr(obj, "operator_rating", None)
        return round(value, 1) if value else None


class TripStopSerializer(serializers.ModelSerializer):
    class Meta:
        model = TripStop
        fields = ["name", "landmark", "at"]


class FlightDetailSerializer(serializers.ModelSerializer):
    origin_airport = serializers.StringRelatedField()
    destination_airport = serializers.StringRelatedField()

    class Meta:
        model = FlightDetail
        exclude = ["id", "trip"]


class TripDetailSerializer(TripSerializer):
    notes = serializers.CharField()
    vehicle_details = serializers.SerializerMethodField()
    operator_details = serializers.SerializerMethodField()
    boarding_points = serializers.SerializerMethodField()
    dropping_points = serializers.SerializerMethodField()
    flight = FlightDetailSerializer(read_only=True, default=None)
    cancellation_rules = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()

    class Meta(TripSerializer.Meta):
        fields = TripSerializer.Meta.fields + [
            "notes", "vehicle_details", "operator_details", "boarding_points", "dropping_points",
            "flight", "cancellation_rules", "reviews",
        ]

    def get_vehicle_details(self, obj):
        v = obj.vehicle
        return {
            "number": v.number, "model_name": v.model_name, "manufacture_year": v.manufacture_year,
            "description": v.description, "total_seats": v.total_seats,
            "images": GalleryImageSerializer(v.gallery.all(), many=True, context=self.context).data,
        }

    def get_operator_details(self, obj):
        p = obj.vehicle.provider
        cover = p.cover_image
        request = self.context.get("request")
        return {"id": p.id, "name": p.name, "tagline": p.tagline, "website": p.website,
                "cover_image": request.build_absolute_uri(cover.url) if cover and request else None}

    def _stops(self, obj, kind):
        return TripStopSerializer([s for s in obj.stops.all() if s.stop_type == kind], many=True).data

    def get_boarding_points(self, obj):
        return self._stops(obj, TripStop.StopType.BOARDING)

    def get_dropping_points(self, obj):
        return self._stops(obj, TripStop.StopType.DROPPING)

    def get_cancellation_rules(self, obj):
        rules = CancellationRule.objects.filter(provider=obj.vehicle.provider)
        return [{"hours_before": r.hours_before, "refund_percent": r.refund_percent} for r in rules]

    def get_reviews(self, obj):
        return approved_reviews(obj.vehicle.provider)
