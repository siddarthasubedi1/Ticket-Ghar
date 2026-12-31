from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(request):
    return JsonResponse(
        {
            "status": "ok",
            "message": "Ticket Ghar API is running",
        }
    )


admin.site.site_header = "TicketGhar administration"
admin.site.site_title = "TicketGhar admin"
admin.site.index_title = "Manage the platform"

urlpatterns = [
    path("", health_check, name="health-check"),
    path("admin/", admin.site.urls),
    path("accounts/", include("accounts.urls")),
    path("providers/", include("providers.urls")),
    path("transport/", include("transport.urls")),
    path("catalog/", include("catalog.urls")),
    path("bookings/", include("bookings.urls")),
    path("activities/", include("activities.urls")),
    path("packages/", include("packages.urls")),
    path("support/", include("support.urls")),
    path("payments/", include("payments.urls")),
    path("company/", include("dashboard.urls")),
    path("files/", include("providers.file_urls")),
]

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )
