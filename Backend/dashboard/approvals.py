from django.core.exceptions import ValidationError as ModelError
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import ValidationError

from activities.models import Activity, TimeSlot
from bookings.services import ensure_trip_seats
from packages.models import Departure, Package
from providers.models import ChangeRequest
from transport.models import Trip
from transport.layout import generate_seats_for
from transport.returns import create_return

from .serializers import RouteSerializer, TripSerializer, VehicleSerializer

ALLOWED = {"BUS": ("VEHICLE", "ROUTE", "TRIP"), "FLIGHT": ("VEHICLE", "ROUTE", "TRIP"),
           "CABLE_CAR": ("ACTIVITY", "SLOT"), "PARAGLIDING": ("ACTIVITY", "SLOT"),
           "ADVENTURE": ("ACTIVITY", "SLOT", "PACKAGE", "DEPARTURE"), "TRAVEL_AGENCY": ("PACKAGE", "DEPARTURE")}
FIELDS = {"ACTIVITY": (Activity, ("name", "location", "price", "duration_minutes", "description")),
          "PACKAGE": (Package, ("title", "days", "price", "description")),
          "SLOT": (TimeSlot, ("starts_at", "capacity")), "DEPARTURE": (Departure, ("start_date", "capacity"))}


def _return(trip, data):
    start = parse_datetime(str(data.get("return_departure") or ""))
    if not start:
        raise ValidationError("Choose the return date and time.")
    if timezone.is_naive(start):
        start = timezone.make_aware(start)
    if start < trip.arrival_at:
        raise ValidationError("The return must leave after the first trip arrives.")
    back = create_return(trip, start)
    if not back:
        raise ValidationError("That vehicle already has a trip at the return time.")
    return back


def apply(kind, provider, data):
    """Create the real object. Raises if the data is not valid."""
    if kind not in ALLOWED.get(provider.provider_type, ()):
        raise ValidationError("Your company type can't add this.")
    if kind == "TRIP" and data.get("return_of"):
        trip = Trip.objects.filter(pk=data["return_of"], vehicle__provider=provider).first()
        if not trip:
            raise ValidationError("Choose one of your own trips.")
        return _return(trip, data)
    serializers = {"VEHICLE": VehicleSerializer, "ROUTE": RouteSerializer, "TRIP": TripSerializer}
    if kind in serializers:
        s = serializers[kind](data=data, context={"provider": provider, "request": None})
        s.is_valid(raise_exception=True)
        extra = {"VEHICLE": {"provider": provider}, "ROUTE": {"mode": provider.provider_type}}.get(kind, {})
        obj = s.save(**extra)
        if kind == "VEHICLE":
            generate_seats_for(obj)
        if kind == "TRIP":
            ensure_trip_seats(obj)
            if data.get("return_departure"):
                _return(obj, data)
        return obj
    model, names = FIELDS[kind]
    obj = model(**{n: data.get(n) for n in names})
    if kind == "ACTIVITY":
        obj.provider = provider
        obj.activity_type = "CABLE_CAR" if provider.provider_type == "CABLE_CAR" else "PARAGLIDING"
    if kind == "PACKAGE":
        obj.provider = provider
    if kind == "SLOT":
        obj.activity = Activity.objects.filter(provider=provider, pk=data.get("parent") or 0).first()
    if kind == "DEPARTURE":
        obj.package = Package.objects.filter(provider=provider, pk=data.get("parent") or 0).first()
    if getattr(obj, "activity_id", 1) is None or getattr(obj, "package_id", 1) is None:
        raise ValidationError("Choose one of your own services.")
    try:
        obj.full_clean()
        obj.save()
    except ModelError as exc:
        raise ValidationError(exc.message_dict)
    return obj


def submit(request, kind, data):
    """Check the data by creating it and rolling back, then store it for the admin."""
    try:
        with transaction.atomic():
            apply(kind, request.provider, data)
            transaction.set_rollback(True)
    except (IntegrityError, ModelError, TypeError, ValueError):
        raise ValidationError("Some details are invalid or already exist.")
    return ChangeRequest.objects.create(provider=request.provider, requested_by=request.user, kind=kind, data=data)
