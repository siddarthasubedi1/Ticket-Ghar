from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny

from backend.pagination import StandardPagination

from .models import Trip
from .serializers import TripSerializer


class BusSearchView(ListAPIView):
    permission_classes = [AllowAny]
    pagination_class = StandardPagination
    serializer_class = TripSerializer

    def get_queryset(self):
        trips = Trip.objects.filter(
            route__mode="BUS",
            status=Trip.Status.SCHEDULED,
            departure_at__gte=timezone.now(),
            vehicle__provider__status="APPROVED",
        ).select_related("route", "vehicle__provider")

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
