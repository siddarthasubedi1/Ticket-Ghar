from django.contrib import admin
from django.contrib.contenttypes.admin import GenericTabularInline

from .models import FAQ, Airport, CancellationRule, Destination, Facility, GalleryImage, Review


class GalleryInline(GenericTabularInline):
    model = GalleryImage
    extra = 1


class FAQInline(GenericTabularInline):
    model = FAQ
    extra = 1


@admin.register(Destination)
class DestinationAdmin(admin.ModelAdmin):
    list_display = ("name", "region", "is_featured", "is_active")
    list_filter = ("is_featured", "is_active")
    search_fields = ("name", "region")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [GalleryInline, FAQInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("user", "content_type", "object_id", "rating", "is_approved", "created_at")
    list_filter = ("is_approved", "rating", "content_type")
    actions = ["approve"]

    @admin.action(description="Approve selected reviews")
    def approve(self, request, queryset):
        self.message_user(request, f"{queryset.update(is_approved=True)} reviews approved.")


admin.site.register([Facility, Airport, CancellationRule])
