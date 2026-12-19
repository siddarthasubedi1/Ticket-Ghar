from django.contrib import admin

from catalog.admin import FAQInline, GalleryInline

from .models import Departure, ItineraryDay, Package


class ItineraryInline(admin.TabularInline):
    model = ItineraryDay
    extra = 1


class DepartureInline(admin.TabularInline):
    model = Departure
    extra = 1


@admin.register(Package)
class PackageAdmin(admin.ModelAdmin):
    list_display = ("title", "provider", "days", "price", "difficulty", "is_active")
    list_filter = ("difficulty", "is_active")
    search_fields = ("title",)
    filter_horizontal = ("destinations",)
    inlines = [ItineraryInline, DepartureInline, GalleryInline, FAQInline]
