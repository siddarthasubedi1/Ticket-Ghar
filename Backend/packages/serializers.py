from rest_framework import serializers

from .models import Departure, Package


class DepartureSerializer(serializers.ModelSerializer):
    seats_left = serializers.SerializerMethodField()

    class Meta:
        model = Departure
        fields = ["id", "start_date", "capacity", "seats_left"]

    def get_seats_left(self, obj):
        return obj.capacity - obj.booked_count


class PackageSerializer(serializers.ModelSerializer):
    operator = serializers.CharField(source="provider.name")
    departures = DepartureSerializer(many=True, read_only=True)

    class Meta:
        model = Package
        fields = ["id", "title", "description", "days", "price", "image", "operator", "departures"]
