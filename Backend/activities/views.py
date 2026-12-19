from django.db.models import Prefetch
from django.utils import timezone
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from catalog.serializers import with_rating

from .models import Activity, TimeSlot
from .serializers import ActivityDetailSerializer, ActivitySerializer


def public_activities():
    upcoming = TimeSlot.objects.filter(starts_at__gt=timezone.now())
    queryset = (
        Activity.objects.filter(is_active=True, provider__status="APPROVED")
        .select_related("provider", "destination")
        .prefetch_related(Prefetch("time_slots", queryset=upcoming), "gallery")
    )
    return with_rating(queryset)


class ActivityListView(ListAPIView):
    """Public list. Filter with ?type=CABLE_CAR or PARAGLIDING, and ?destination=<slug>."""

    permission_classes = [AllowAny]
    serializer_class = ActivitySerializer

    def get_queryset(self):
        activities = public_activities().order_by("name")
        params = self.request.query_params
        if params.get("type"):
            activities = activities.filter(activity_type=params["type"])
        if params.get("destination"):
            activities = activities.filter(destination__slug=params["destination"])
        return activities


class ActivityDetailView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ActivityDetailSerializer

    def get_queryset(self):
        return public_activities().prefetch_related("facilities", "faqs")
