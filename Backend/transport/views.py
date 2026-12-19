from django.db.models import Avg, Q
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from backend.pagination import StandardPagination

from .models import Trip
from .serializers import TripDetailSerializer, TripSerializer

PROVIDER_RATING = Avg(
    "vehicle__provider__reviews__rating", filter=Q(vehicle__provider__reviews__is_approved=True)
)


def listed_trips():
    return (
        Trip.objects.filter(status=Trip.Status.SCHEDULED, vehicle__provider__status="APPROVED")
        .select_related("route", "vehicle__provider", "flight__origin_airport", "flight__destination_airport")
        .prefetch_related("vehicle__facilities", "vehicle__gallery")
    )


class TripSearchView(ListAPIView):
    """Search upcoming trips. ?from=&to=&date=YYYY-MM-DD"""

    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    serializer_class = TripSerializer
    mode = "BUS"

    def get_queryset(self):
        trips = listed_trips().filter(route__mode=self.mode, departure_at__gte=timezone.now())
        trips = trips.annotate(operator_rating=PROVIDER_RATING).order_by("departure_at", "id")

        params = self.request.query_params
        if params.get("from"):
            trips = trips.filter(route__origin__icontains=params["from"].strip())
        if params.get("to"):
            trips = trips.filter(route__destination__icontains=params["to"].strip())
        if params.get("date"):
            try:
                date = parse_date(params["date"])
            except ValueError:
                date = None
            if not date:
                raise ValidationError({"date": "Use the format YYYY-MM-DD."})
            trips = trips.filter(departure_at__date=date)
        return trips


class BusSearchView(TripSearchView):
    mode = "BUS"


class FlightSearchView(TripSearchView):
    mode = "FLIGHT"


class TripDetailView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = TripDetailSerializer

    def get_queryset(self):
        return listed_trips().prefetch_related("stops").annotate(operator_rating=PROVIDER_RATING)
