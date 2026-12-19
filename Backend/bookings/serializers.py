from django.utils import timezone
from rest_framework import serializers

from accounts.validators import phone_validator
from transport.serializers import TripSerializer

from .models import Booking, Passenger, TripSeat


class TripSeatSerializer(serializers.ModelSerializer):
    seat_number = serializers.CharField(source="seat.seat_number")
    row = serializers.IntegerField(source="seat.row")
    column = serializers.IntegerField(source="seat.column")
    status = serializers.SerializerMethodField()

    class Meta:
        model = TripSeat
        fields = ["id", "seat_number", "row", "column", "status"]

    def get_status(self, obj):
        # An expired hold counts as free.
        if obj.status == "HELD" and obj.held_until <= timezone.now():
            return "AVAILABLE"
        return obj.status


class PassengerSerializer(serializers.ModelSerializer):
    trip_seat_id = serializers.IntegerField()
    age = serializers.IntegerField(min_value=1, max_value=120)
    phone = serializers.CharField(max_length=10, required=False, allow_blank=True, validators=[phone_validator])

    class Meta:
        model = Passenger
        fields = ["trip_seat_id", "name", "age", "gender", "phone"]


class HoldSerializer(serializers.Serializer):
    trip_id = serializers.IntegerField()
    passengers = PassengerSerializer(many=True, allow_empty=False, max_length=6)


class PassengerOutSerializer(serializers.ModelSerializer):
    seat_number = serializers.CharField(source="trip_seat.seat.seat_number", default=None)

    class Meta:
        model = Passenger
        fields = ["name", "age", "gender", "phone", "seat_number"]


class BookingSerializer(serializers.ModelSerializer):
    trip = TripSerializer(read_only=True)
    passengers = PassengerOutSerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = ["code", "status", "quantity", "total_amount", "expires_at", "created_at", "trip", "passengers"]
