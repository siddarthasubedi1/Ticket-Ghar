from django.contrib import admin, messages

from bookings.services import ensure_trip_seats
from catalog.admin import GalleryInline

from .layout import generate_seats_for
from .returns import create_return
from .models import FlightDetail, Route, Seat, Trip, TripStop, Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = (
        "number",
        "provider",
        "vehicle_type",
        "model_name",
        "total_seats",
        "status",
        "seat_columns",
        "aisle_after",
    )
    filter_horizontal = ("facilities",)
    list_filter = ("status", "provider")
    search_fields = ("number", "model_name")
    inlines = [GalleryInline]
    actions = ["generate_seats"]

    @admin.action(
        description="Generate seats from total seats and the vehicle's seat layout"
    )
    def generate_seats(self, request, queryset):
        for vehicle in queryset:
            created = generate_seats_for(vehicle)
            if not created:
                self.message_user(
                    request,
                    f"{vehicle}: skipped (already has seats or too large).",
                    messages.WARNING,
                )
            else:
                self.message_user(request, f"{vehicle}: {created} seats created.")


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
    search_fields = (
        "route__origin",
        "route__destination",
        "vehicle__number",
        "vehicle__provider__name",
    )
    list_select_related = ("route", "vehicle")
    date_hierarchy = "departure_at"
    inlines = [TripStopInline, FlightDetailInline]
    actions = ["create_missing_seats", "add_return"]

    def get_readonly_fields(self, request, obj=None):
        # A cancelled trip has refunded its bookings, so it can't be reopened.
        return ("status",) if obj and obj.status == Trip.Status.CANCELLED else ()

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)

    def _return_for(self, request, trip):
        back = create_return(trip)
        if back:
            self.message_user(request, f"Return trip added: {back}")
        else:
            self.message_user(
                request,
                f"No return added for {trip}: the vehicle is busy then.",
                messages.WARNING,
            )

    @admin.action(description="Create return trip (next day)")
    def add_return(self, request, queryset):
        for trip in queryset:
            self._return_for(request, trip)

    @admin.action(description="Create missing trip seats")
    def create_missing_seats(self, request, queryset):
        created = sum(ensure_trip_seats(trip) for trip in queryset)
        self.message_user(request, f"{created} trip seats created.")


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ("origin", "destination", "mode", "distance_km")
    list_filter = ("mode",)
    search_fields = ("origin", "destination")


@admin.register(Seat)
class SeatAdmin(admin.ModelAdmin):
    list_display = ("seat_number", "vehicle", "row", "column")
    search_fields = ("vehicle__number", "seat_number")
    list_select_related = ("vehicle",)
