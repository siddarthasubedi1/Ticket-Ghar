from django.db.models import Prefetch
from django.utils import timezone
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny

from .models import Activity, TimeSlot
from .serializers import ActivitySerializer


class ActivityListView(ListAPIView):
    """Public list. Filter with ?type=CABLE_CAR or ?type=PARAGLIDING."""

    permission_classes = [AllowAny]
    serializer_class = ActivitySerializer

    def get_queryset(self):
        upcoming = TimeSlot.objects.filter(starts_at__gt=timezone.now())
        activities = (
            Activity.objects.filter(is_active=True, provider__status="APPROVED")
            .select_related("provider")
            .prefetch_related(Prefetch("time_slots", queryset=upcoming))
            .order_by("name")
        )
        kind = self.request.query_params.get("type")
        return activities.filter(activity_type=kind) if kind else activities
