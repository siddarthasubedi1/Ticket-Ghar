from rest_framework import serializers

from .models import Trip


class TripSerializer(serializers.ModelSerializer):
    origin = serializers.CharField(source="route.origin")
    destination = serializers.CharField(source="route.destination")
    operator = serializers.CharField(source="vehicle.provider.name")
    vehicle_type = serializers.CharField(source="vehicle.vehicle_type")

    class Meta:
        model = Trip
        fields = [
            "id",
            "origin",
            "destination",
            "operator",
            "vehicle_type",
            "departure_at",
            "arrival_at",
            "fare",
        ]
