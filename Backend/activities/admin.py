from django.contrib import admin

from catalog.admin import FAQInline, GalleryInline

from .models import Activity, TimeSlot


class TimeSlotInline(admin.TabularInline):
    model = TimeSlot
    extra = 1


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ("name", "activity_type", "destination", "provider", "price", "is_active")
    list_filter = ("activity_type", "difficulty", "is_active")
    search_fields = ("name", "location")
    filter_horizontal = ("facilities",)
    inlines = [TimeSlotInline, GalleryInline, FAQInline]
