from rest_framework import serializers

from activities.models import Activity, TimeSlot
from bookings.models import Booking, Passenger, TripSeat
from catalog.models import GalleryImage
from packages.models import Departure, Package
from providers.models import ServiceProvider
from transport.models import Route, Trip, Vehicle

from .scope import mask_email, mask_phone


class PhotoSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = GalleryImage
        fields = ["id", "url", "image_type", "caption"]

    def get_url(self, obj):
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url


class VehicleSerializer(serializers.ModelSerializer):
    photos = serializers.SerializerMethodField()
    upcoming_trips = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Vehicle
        fields = ["id", "number", "vehicle_type", "model_name", "manufacture_year", "total_seats", "status",
                  "seat_columns", "aisle_after", "description", "photos", "upcoming_trips"]

    def get_photos(self, obj):
        return PhotoSerializer(obj.gallery.all(), many=True, context=self.context).data

    def validate(self, attrs):
        v = self.instance
        if v and v.seats.exists() and any(k in attrs and attrs[k] != getattr(v, k) for k in ("total_seats", "seat_columns")):
            raise serializers.ValidationError({"total_seats": "Seats already exist for this vehicle. Ask the admin to change its layout."})
        return attrs

    def validate_number(self, value):
        value = value.strip().upper()
        qs = Vehicle.objects.filter(number__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A vehicle with this registration number already exists.")
        return value


class RouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Route
        fields = ["id", "origin", "destination", "mode", "distance_km"]
        read_only_fields = ["mode"]


class TripSerializer(serializers.ModelSerializer):
    origin = serializers.CharField(source="route.origin", read_only=True)
    destination = serializers.CharField(source="route.destination", read_only=True)
    vehicle_number = serializers.CharField(source="vehicle.number", read_only=True)
    seats_total = serializers.IntegerField(read_only=True, default=0)
    seats_booked = serializers.IntegerField(read_only=True, default=0)
    seats_held = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Trip
        fields = ["id", "route", "origin", "destination", "vehicle", "vehicle_number", "departure_at", "arrival_at",
                  "fare", "status", "notes", "seats_total", "seats_booked", "seats_held"]

    def validate(self, attrs):
        t = self.instance
        if t and (attrs.get("route", t.route) != t.route or attrs.get("vehicle", t.vehicle) != t.vehicle):
            raise serializers.ValidationError("Only the admin can change this. Send a route change request.")
        return self._validate(attrs)

    def _validate(self, attrs):
        provider = self.context["provider"]
        vehicle = attrs.get("vehicle") or getattr(self.instance, "vehicle", None)
        route = attrs.get("route") or getattr(self.instance, "route", None)
        if vehicle and vehicle.provider_id != provider.id:
            raise serializers.ValidationError({"vehicle": "This vehicle does not belong to your company."})
        if route and route.mode != provider.provider_type:
            raise serializers.ValidationError({"route": "This route does not match your service type."})
        dep = attrs.get("departure_at") or getattr(self.instance, "departure_at", None)
        arr = attrs.get("arrival_at") or getattr(self.instance, "arrival_at", None)
        if dep and arr and arr <= dep:
            raise serializers.ValidationError({"arrival_at": "Arrival must be after departure."})
        return attrs


class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Activity
        fields = ["id", "name", "activity_type", "location", "price", "duration_minutes", "is_active"]


class TimeSlotSerializer(serializers.ModelSerializer):
    activity_name = serializers.CharField(source="activity.name", read_only=True)
    remaining = serializers.SerializerMethodField()

    class Meta:
        model = TimeSlot
        fields = ["id", "activity", "activity_name", "starts_at", "capacity", "booked_count", "remaining"]

    def get_remaining(self, obj):
        return max(obj.capacity - obj.booked_count, 0)


class PackageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Package
        fields = ["id", "title", "days", "price", "is_active"]


class DepartureSerializer(serializers.ModelSerializer):
    package_title = serializers.CharField(source="package.title", read_only=True)
    remaining = serializers.SerializerMethodField()

    class Meta:
        model = Departure
        fields = ["id", "package", "package_title", "start_date", "capacity", "booked_count", "remaining"]

    def get_remaining(self, obj):
        return max(obj.capacity - obj.booked_count, 0)


class BookingRowSerializer(serializers.ModelSerializer):
    service = serializers.SerializerMethodField()
    when = serializers.SerializerMethodField()
    customer = serializers.SerializerMethodField()
    payment_status = serializers.SerializerMethodField()
    seats = serializers.SerializerMethodField()
    passengers = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = ["code", "status", "payment_status", "quantity", "total_amount", "created_at", "service", "when",
                  "customer", "seats", "passengers"]

    def _full(self):
        return self.context.get("full_contact", False)

    def get_service(self, obj):
        if obj.trip_id:
            return f"{obj.trip.route.origin} → {obj.trip.route.destination} ({obj.trip.vehicle.number})"
        if obj.time_slot_id:
            return obj.time_slot.activity.name
        return obj.departure.package.title

    def get_when(self, obj):
        if obj.trip_id:
            return obj.trip.departure_at
        return obj.time_slot.starts_at if obj.time_slot_id else obj.departure.start_date

    def get_customer(self, obj):
        phone = obj.contact_phone or obj.user.phone
        return {
            "name": f"{obj.user.first_name} {obj.user.last_name}".strip(),
            "email": mask_email(obj.contact_email or obj.user.email),
            "phone": phone if self._full() else mask_phone(phone),
        }

    def get_payment_status(self, obj):
        statuses = [p.status for p in obj.payments.all()]
        if "SUCCESS" in statuses:
            return "PAID"
        if "REFUNDED" in statuses:
            return "REFUNDED"
        return "UNPAID"

    def get_seats(self, obj):
        return [p.trip_seat.seat.seat_number for p in obj.passengers.all() if p.trip_seat_id]

    def get_passengers(self, obj):
        return [{"name": p.name, "age": p.age, "gender": p.gender} for p in obj.passengers.all()]


class CompanyProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceProvider
        fields = ["id", "name", "provider_type", "registration_number", "status", "is_verified", "email", "phone",
                  "address", "website", "tagline", "description", "operating_locations", "logo", "cover_image"]
        read_only_fields = ["name", "provider_type", "registration_number", "status", "is_verified"]
