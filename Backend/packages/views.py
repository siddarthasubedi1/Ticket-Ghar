from django.db.models import Prefetch
from django.utils import timezone
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from catalog.serializers import with_rating

from .models import Departure, Package
from .serializers import PackageDetailSerializer, PackageSerializer


def public_packages():
    upcoming = Departure.objects.filter(start_date__gte=timezone.localdate())
    queryset = (
        Package.objects.filter(is_active=True, provider__status="APPROVED")
        .select_related("provider")
        .prefetch_related(Prefetch("departures", queryset=upcoming), "gallery", "destinations")
    )
    return with_rating(queryset)


class PackageListView(ListAPIView):
    """Public list. Filter with ?destination=<slug>."""

    permission_classes = [AllowAny]
    serializer_class = PackageSerializer

    def get_queryset(self):
        packages = public_packages().order_by("title")
        slug = self.request.query_params.get("destination")
        return packages.filter(destinations__slug=slug) if slug else packages


class PackageDetailView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = PackageDetailSerializer

    def get_queryset(self):
        return public_packages().prefetch_related("itinerary", "faqs")
