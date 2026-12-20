from django.contrib import admin

from payments.models import Payment

from .models import Booking, Passenger, TripSeat


class PassengerInline(admin.TabularInline):
    model = Passenger
    extra = 0
    readonly_fields = ("trip_seat",)


class PaymentInline(admin.TabularInline):
    model = Payment
    extra = 0
    can_delete = False
    fields = ("reference", "gateway", "amount", "status", "paid_at")
    readonly_fields = fields

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("code", "user", "kind", "quantity", "total_amount", "status", "created_at")
    list_filter = ("status",)
    search_fields = ("code", "user__email", "contact_phone")
    date_hierarchy = "created_at"
    inlines = [PassengerInline, PaymentInline]
    # Status/amount are driven by the booking and payment services, never edited by hand.
    readonly_fields = ("code", "user", "trip", "time_slot", "departure", "quantity", "total_amount", "status",
                       "expires_at", "confirmed_at", "cancelled_at", "cancel_reason", "created_at", "updated_at")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(TripSeat)
class TripSeatAdmin(admin.ModelAdmin):
    list_display = ("trip", "seat", "status", "booking", "held_until")
    list_filter = ("status",)
    readonly_fields = ("trip", "seat", "booking", "held_until")

    def has_add_permission(self, request):
        return False
