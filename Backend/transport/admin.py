from math import ceil

from django.contrib import admin, messages

from bookings.services import ensure_trip_seats
from catalog.admin import GalleryInline

from .models import FlightDetail, Route, Seat, Trip, TripStop, Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("number", "provider", "vehicle_type", "model_name", "total_seats", "is_active")
    filter_horizontal = ("facilities",)
    inlines = [GalleryInline]
    actions = ["generate_seats"]

    @admin.action(description="Generate seats (2 + 2 layout) from total seats")
    def generate_seats(self, request, queryset):
        for vehicle in queryset:
            rows = ceil(vehicle.total_seats / 4)
            if vehicle.seats.exists() or rows > 26:
                self.message_user(request, f"{vehicle}: skipped (already has seats or too large).", messages.WARNING)
                continue
            seats = [
                Seat(vehicle=vehicle, seat_number=f"{chr(64 + r)}{c}", row=r, column=c)
                for r in range(1, rows + 1)
                for c in range(1, 5)
            ][: vehicle.total_seats]
            Seat.objects.bulk_create(seats)
            self.message_user(request, f"{vehicle}: {len(seats)} seats created.")


class TripStopInline(admin.TabularInline):
    model = TripStop
    extra = 1


class FlightDetailInline(admin.StackedInline):
    model = FlightDetail
    extra = 0


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ("route", "vehicle", "departure_at", "fare", "status")
    list_filter = ("status", "route__mode")
    inlines = [TripStopInline, FlightDetailInline]
    actions = ["create_missing_seats"]

    @admin.action(description="Create missing trip seats")
    def create_missing_seats(self, request, queryset):
        created = sum(ensure_trip_seats(trip) for trip in queryset)
        self.message_user(request, f"{created} trip seats created.")


admin.site.register([Route, Seat])
