from rest_framework import serializers

from .models import Activity, TimeSlot


class TimeSlotSerializer(serializers.ModelSerializer):
    seats_left = serializers.SerializerMethodField()

    class Meta:
        model = TimeSlot
        fields = ["id", "starts_at", "capacity", "seats_left"]

    def get_seats_left(self, obj):
        return obj.capacity - obj.booked_count


class ActivitySerializer(serializers.ModelSerializer):
    operator = serializers.CharField(source="provider.name")
    time_slots = TimeSlotSerializer(many=True, read_only=True)

    class Meta:
        model = Activity
        fields = ["id", "name", "activity_type", "location", "price", "duration_minutes", "operator", "time_slots"]
