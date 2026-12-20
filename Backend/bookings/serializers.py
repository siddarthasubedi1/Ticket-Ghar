from django.utils import timezone
from rest_framework import serializers

from accounts.validators import phone_validator
from activities.models import TimeSlot
from packages.models import Departure
from transport.serializers import TripSerializer

from .models import Booking, Passenger, TripSeat


class TripSeatSerializer(serializers.ModelSerializer):
    seat_number = serializers.CharField(source="seat.seat_number")
    row = serializers.IntegerField(source="seat.row")
    column = serializers.IntegerField(source="seat.column")
    aisle_after = serializers.IntegerField(source="seat.vehicle.aisle_after")
    status = serializers.SerializerMethodField()

    class Meta:
        model = TripSeat
        fields = ["id", "seat_number", "row", "column", "aisle_after", "status"]

    def get_status(self, obj):
        # An expired hold counts as free.
        if obj.status == "HELD" and obj.held_until and obj.held_until <= timezone.now():
            return "AVAILABLE"
        return obj.status


class PassengerSerializer(serializers.ModelSerializer):
    trip_seat_id = serializers.IntegerField(required=False)
    age = serializers.IntegerField(min_value=1, max_value=120)
    weight_kg = serializers.IntegerField(min_value=10, max_value=300, required=False)
    phone = serializers.CharField(max_length=10, required=False, allow_blank=True, validators=[phone_validator])

    class Meta:
        model = Passenger
        fields = ["trip_seat_id", "name", "age", "gender", "phone", "weight_kg"]


class HoldSerializer(serializers.Serializer):
    trip_id = serializers.IntegerField()
    passengers = PassengerSerializer(many=True, allow_empty=False, max_length=6)
    contact_email = serializers.EmailField(required=False, allow_blank=True)
    contact_phone = serializers.CharField(max_length=10, required=False, allow_blank=True, validators=[phone_validator])

    def validate_passengers(self, value):
        if any("trip_seat_id" not in p for p in value):
            raise serializers.ValidationError("Every passenger needs a seat.")
        return value


class CapacityHoldSerializer(serializers.Serializer):
    time_slot_id = serializers.IntegerField(required=False)
    departure_id = serializers.IntegerField(required=False)
    passengers = PassengerSerializer(many=True, allow_empty=False, max_length=20)
    contact_email = serializers.EmailField(required=False, allow_blank=True)
    contact_phone = serializers.CharField(max_length=10, required=False, allow_blank=True, validators=[phone_validator])

    def validate(self, attrs):
        if bool(attrs.get("time_slot_id")) == bool(attrs.get("departure_id")):
            raise serializers.ValidationError("Provide exactly one of time_slot_id or departure_id.")
        if any("trip_seat_id" in p for p in attrs["passengers"]):
            raise serializers.ValidationError("Seats don't apply to this booking type.")
        return attrs


class PassengerOutSerializer(serializers.ModelSerializer):
    seat_number = serializers.CharField(source="trip_seat.seat.seat_number", default=None)

    class Meta:
        model = Passenger
        fields = ["name", "age", "gender", "phone", "weight_kg", "seat_number"]


class SlotSerializer(serializers.ModelSerializer):
    activity_name = serializers.CharField(source="activity.name")
    location = serializers.CharField(source="activity.location")
    provider_name = serializers.CharField(source="activity.provider.name")

    class Meta:
        model = TimeSlot
        fields = ["id", "activity_id", "activity_name", "location", "provider_name", "starts_at"]


class DepartureOutSerializer(serializers.ModelSerializer):
    package_title = serializers.CharField(source="package.title")
    provider_name = serializers.CharField(source="package.provider.name")
    days = serializers.IntegerField(source="package.days")

    class Meta:
        model = Departure
        fields = ["id", "package_id", "package_title", "provider_name", "days", "start_date"]


class BookingSerializer(serializers.ModelSerializer):
    trip = TripSerializer(read_only=True)
    time_slot = SlotSerializer(read_only=True)
    departure = DepartureOutSerializer(read_only=True)
    passengers = PassengerOutSerializer(many=True, read_only=True)
    kind = serializers.CharField(read_only=True)
    paid = serializers.SerializerMethodField()
    refund = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "code", "kind", "status", "quantity", "total_amount", "expires_at", "created_at", "confirmed_at",
            "cancelled_at", "contact_email", "contact_phone", "trip", "time_slot", "departure", "passengers",
            "paid", "refund",
        ]

    def get_paid(self, obj):
        return any(p.status == "SUCCESS" for p in obj.payments.all())

    def get_refund(self, obj):
        for p in obj.payments.all():
            for r in p.refunds.all():
                return {"amount": r.amount, "percent": r.percent, "status": r.status}
        return None
