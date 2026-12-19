from django.db.models import Prefetch
from django.utils import timezone
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny

from .models import Departure, Package
from .serializers import PackageSerializer


class PackageListView(ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = PackageSerializer

    def get_queryset(self):
        upcoming = Departure.objects.filter(start_date__gte=timezone.localdate())
        return (
            Package.objects.filter(is_active=True, provider__status="APPROVED")
            .select_related("provider")
            .prefetch_related(Prefetch("departures", queryset=upcoming))
            .order_by("title")
        )
