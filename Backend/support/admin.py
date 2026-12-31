from django.contrib import admin

from .models import ContactMessage


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "short_message", "is_resolved", "created_at")
    list_filter = ("is_resolved", "created_at")
    search_fields = ("name", "email", "message")
    readonly_fields = ("name", "email", "message", "created_at")
    actions = ("mark_resolved",)

    @admin.display(description="Message")
    def short_message(self, obj):
        return obj.message[:70]

    @admin.action(description="Mark as resolved")
    def mark_resolved(self, request, queryset):
        self.message_user(
            request, f"{queryset.update(is_resolved=True)} message(s) resolved."
        )

    def has_add_permission(self, request):
        return False
