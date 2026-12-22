from django.core.mail import send_mail
from django.core.exceptions import ValidationError as ModelError
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import ValidationError

from accounts.models import User
from activities.models import Activity, TimeSlot
from bookings.services import ensure_trip_seats
from packages.models import Departure, Package
from providers.models import ChangeRequest
from transport.models import Route, Trip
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


def _change_route(provider, data):
    trip = Trip.objects.filter(pk=data["change_of"], vehicle__provider=provider, status="SCHEDULED").first()
    origin, destination = str(data.get("origin") or "").strip(), str(data.get("destination") or "").strip()
    if not trip or not origin or not destination or origin.lower() == destination.lower():
        raise ValidationError("Choose your scheduled trip and two different places.")
    if trip.trip_seats.filter(status__in=["HELD", "BOOKED"]).exists():
        raise ValidationError("This trip has booked seats. Cancel those bookings first.")
    start = parse_datetime(str(data.get("departure_at") or ""))
    end = parse_datetime(str(data.get("arrival_at") or ""))
    if not start or not end:
        raise ValidationError("Give the new departure and arrival times.")
    start, end = [timezone.make_aware(x) if timezone.is_naive(x) else x for x in (start, end)]
    if end <= start or start <= timezone.now():
        raise ValidationError("Departure must be in the future and before arrival.")
    if Trip.objects.filter(vehicle=trip.vehicle, status="SCHEDULED", departure_at__lt=end, arrival_at__gt=start).exclude(pk=trip.pk).exists():
        raise ValidationError("That vehicle already has a trip at this time.")
    trip.route = (Route.objects.filter(origin__iexact=origin, destination__iexact=destination, mode=provider.provider_type).first()
                  or Route.objects.create(origin=origin, destination=destination, mode=provider.provider_type))
    trip.departure_at, trip.arrival_at = start, end
    trip.save()
    trip.stops.all().delete()  # old boarding points belong to the old route
    return trip


def apply(kind, provider, data):
    """Create the real object. Raises if the data is not valid."""
    if kind not in ALLOWED.get(provider.provider_type, ()):
        raise ValidationError("Your company type can't add this.")
    if kind == "TRIP" and data.get("return_of"):
        trip = Trip.objects.filter(pk=data["return_of"], vehicle__provider=provider).first()
        if not trip:
            raise ValidationError("Choose one of your own trips.")
        return _return(trip, data)
    if kind == "TRIP" and data.get("change_of"):
        return _change_route(provider, data)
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
    item = ChangeRequest.objects.create(provider=request.provider, requested_by=request.user, kind=kind, data=data)
    admins = list(User.objects.filter(is_superuser=True, is_active=True).values_list("email", flat=True))
    send_mail(f"New request from {request.provider.name}", f"{kind}: {data}\nReview it in the admin under Change requests.",
              None, admins, fail_silently=True)
    return item
