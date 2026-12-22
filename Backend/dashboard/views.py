from datetime import timedelta
from decimal import Decimal

from django.contrib.contenttypes.models import ContentType
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncDate, TruncMonth
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .approvals import submit
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsCompanyMember
from activities.models import Activity, TimeSlot
from bookings.models import Booking, TripSeat
from bookings.services import ensure_trip_seats
from catalog.models import GalleryImage, Review
from packages.models import Departure, Package
from payments.models import Payment, Refund
from transport.layout import generate_seats_for
from transport.models import Route, Trip, Vehicle

from .scope import mask_email, provider_bookings
from .serializers import (
    ActivitySerializer,
    BookingRowSerializer,
    CompanyProfileSerializer,
    DepartureSerializer,
    PackageSerializer,
    RouteSerializer,
    TimeSlotSerializer,
    TripSerializer,
    VehicleSerializer,
)

MANAGERS = {"OWNER", "MANAGER"}


class CompanyView:
    """Mixin: active membership in an approved company on every request; only OWNER/MANAGER may write."""

    permission_classes = [IsCompanyMember]
    write_roles = MANAGERS

    @property
    def provider(self):
        return self.request.provider

    def get_serializer_context(self):
        ctx = (
            super().get_serializer_context()
            if hasattr(super(), "get_serializer_context")
            else {}
        )
        ctx.update(
            request=self.request,
            provider=self.request.provider,
            full_contact=self.request.membership.role in MANAGERS,
        )
        return ctx


class RequestOnCreate:
    """Companies can't add things directly: a POST becomes a request for the admin."""

    def create(self, request, *args, **kwargs):
        submit(request, self.request_kind, dict(request.data.items()))
        return Response(
            {"message": "Request sent to the admin for approval."}, status=202
        )


class RequestView(CompanyView, APIView):
    def get(self, request):
        return Response(
            [
                {
                    "id": r.id,
                    "kind": r.kind,
                    "status": r.status,
                    "data": r.data,
                    "created_at": r.created_at,
                }
                for r in request.provider.change_requests.all()[:100]
            ]
        )

    def post(self, request):
        submit(request, request.data.get("kind"), request.data.get("data") or {})
        return Response(
            {"message": "Request sent to the admin for approval."}, status=202
        )


# ------------------------------------------------------------------ overview
def period_start(period):
    days = {"7d": 7, "30d": 30, "90d": 90}.get(period)
    now = timezone.now()
    if days:
        return now - timedelta(days=days)
    if period == "year":
        return now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    return now - timedelta(days=30)


class CompanyMeView(CompanyView, APIView):
    def get(self, request):
        p = request.provider
        return Response(
            {
                "id": p.id,
                "name": p.name,
                "provider_type": p.provider_type,
                "role": request.membership.role,
                "logo": request.build_absolute_uri(p.logo.url) if p.logo else None,
                "status": p.status,
                "is_verified": p.is_verified,
            }
        )


class OverviewView(CompanyView, APIView):
    def get(self, request):
        p, now = request.provider, timezone.now()
        start = period_start(request.query_params.get("period", "30d"))
        bookings = provider_bookings(p)

        seat_rows = (
            TripSeat.objects.filter(
                trip__vehicle__provider=p,
                trip__status="SCHEDULED",
                trip__departure_at__gt=now,
            )
            .values("status")
            .annotate(n=Count("id"))
        )
        seats = {r["status"]: r["n"] for r in seat_rows}
        slot = TimeSlot.objects.filter(
            activity__provider=p, starts_at__gt=now
        ).aggregate(c=Sum("capacity"), b=Sum("booked_count"))
        dep = Departure.objects.filter(
            package__provider=p, start_date__gt=now.date()
        ).aggregate(c=Sum("capacity"), b=Sum("booked_count"))
        capacity = sum(seats.values()) + (slot["c"] or 0) + (dep["c"] or 0)
        taken = (
            seats.get("BOOKED", 0)
            + seats.get("HELD", 0)
            + (slot["b"] or 0)
            + (dep["b"] or 0)
        )

        paid = Payment.objects.filter(
            booking__in=bookings, status=Payment.Status.SUCCESS, paid_at__gte=start
        )
        revenue = paid.aggregate(t=Sum("amount"))["t"] or Decimal("0")
        refunded = Refund.objects.filter(
            payment__booking__in=bookings,
            status__in=["APPROVED", "COMPLETED"],
            created_at__gte=start,
        ).aggregate(t=Sum("amount"))["t"] or Decimal("0")
        daily = (
            paid.annotate(d=TruncDate("paid_at"))
            .values("d")
            .annotate(revenue=Sum("amount"), n=Count("id"))
            .order_by("d")
        )
        by_status = {
            r["status"]: r["n"]
            for r in bookings.values("status").annotate(n=Count("id"))
        }
        return Response(
            {
                "services": {
                    "vehicles": p.vehicles.count(),
                    "activities": p.activities.count(),
                    "packages": p.packages.count(),
                },
                "schedules": {
                    "trips": Trip.objects.filter(vehicle__provider=p).count(),
                    "upcoming_trips": Trip.objects.filter(
                        vehicle__provider=p, status="SCHEDULED", departure_at__gt=now
                    ).count(),
                    "upcoming_slots": TimeSlot.objects.filter(
                        activity__provider=p, starts_at__gt=now
                    ).count(),
                    "upcoming_departures": Departure.objects.filter(
                        package__provider=p, start_date__gt=now.date()
                    ).count(),
                },
                "bookings": {
                    "total": sum(by_status.values()),
                    **{k.lower(): v for k, v in by_status.items()},
                },
                "capacity": {
                    "total": capacity,
                    "booked": taken,
                    "available": max(capacity - taken - seats.get("BLOCKED", 0), 0),
                    "blocked": seats.get("BLOCKED", 0),
                    "seat_breakdown": seats,
                },
                "revenue": {
                    "gross": revenue,
                    "refunded": refunded,
                    "net": revenue - refunded,
                    "period": request.query_params.get("period", "30d"),
                },
                "daily": [
                    {"date": r["d"], "revenue": r["revenue"], "payments": r["n"]}
                    for r in daily
                ],
            }
        )


# ------------------------------------------------------------------ vehicles
class VehicleListCreate(RequestOnCreate, CompanyView, generics.ListCreateAPIView):
    request_kind = "VEHICLE"
    serializer_class = VehicleSerializer
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def get_queryset(self):
        qs = (
            Vehicle.objects.filter(provider=self.provider)
            .prefetch_related("gallery")
            .annotate(
                upcoming_trips=Count(
                    "trips",
                    filter=Q(
                        trips__status="SCHEDULED",
                        trips__departure_at__gt=timezone.now(),
                    ),
                    distinct=True,
                )
            )
            .order_by("number")
        )
        q = self.request.query_params
        if q.get("status"):
            qs = qs.filter(status=q["status"])
        if q.get("search"):
            qs = qs.filter(
                Q(number__icontains=q["search"]) | Q(model_name__icontains=q["search"])
            )
        return qs


class VehicleDetail(CompanyView, generics.RetrieveUpdateAPIView):
    serializer_class = VehicleSerializer

    def get_queryset(self):
        return Vehicle.objects.filter(provider=self.provider).prefetch_related(
            "gallery"
        )


class VehiclePhotos(CompanyView, APIView):
    parser_classes = [MultiPartParser]

    def post(self, request, pk):
        vehicle = get_object_or_404(Vehicle, pk=pk, provider=request.provider)
        image = request.FILES.get("image")
        kind = request.data.get("image_type", "GENERAL")
        if not image:
            raise ValidationError({"image": "Choose a file."})
        if kind not in GalleryImage.ImageType.values:
            raise ValidationError({"image_type": "Unknown photo type."})
        if image.size > 5 * 1024 * 1024 or not (image.content_type or "").startswith(
            "image/"
        ):
            raise ValidationError({"image": "Upload an image under 5 MB."})
        ct = ContentType.objects.get_for_model(Vehicle)
        photo = GalleryImage.objects.create(
            content_type=ct,
            object_id=vehicle.id,
            image=image,
            image_type=kind,
            caption=request.data.get("caption", ""),
        )
        return Response(
            {
                "id": photo.id,
                "url": request.build_absolute_uri(photo.image.url),
                "image_type": kind,
            },
            status=201,
        )

    def delete(self, request, pk):
        vehicle = get_object_or_404(Vehicle, pk=pk, provider=request.provider)
        ct = ContentType.objects.get_for_model(Vehicle)
        get_object_or_404(
            GalleryImage,
            pk=request.query_params.get("photo"),
            content_type=ct,
            object_id=vehicle.id,
        ).delete()
        return Response(status=204)


# ------------------------------------------------------------------ routes & trips
class RouteListCreate(RequestOnCreate, CompanyView, generics.ListCreateAPIView):
    request_kind = "ROUTE"
    serializer_class = RouteSerializer
    pagination_class = None

    def get_queryset(self):
        return Route.objects.filter(mode=self.provider.provider_type).order_by(
            "origin", "destination"
        )


def trips_for(provider):
    return (
        Trip.objects.filter(vehicle__provider=provider)
        .select_related("route", "vehicle")
        .annotate(
            seats_total=Count("trip_seats"),
            seats_booked=Count("trip_seats", filter=Q(trip_seats__status="BOOKED")),
            seats_held=Count(
                "trip_seats",
                filter=Q(
                    trip_seats__status="HELD", trip_seats__held_until__gt=timezone.now()
                ),
            ),
        )
    )


class TripListCreate(RequestOnCreate, CompanyView, generics.ListCreateAPIView):
    request_kind = "TRIP"
    serializer_class = TripSerializer

    def get_queryset(self):
        qs, q = trips_for(self.provider), self.request.query_params
        if q.get("vehicle"):
            qs = qs.filter(vehicle_id=q["vehicle"])
        if q.get("status"):
            qs = qs.filter(status=q["status"])
        if q.get("date_from"):
            qs = qs.filter(departure_at__date__gte=q["date_from"])
        if q.get("date_to"):
            qs = qs.filter(departure_at__date__lte=q["date_to"])
        if q.get("search"):
            qs = qs.filter(
                Q(route__origin__icontains=q["search"])
                | Q(route__destination__icontains=q["search"])
            )
        return qs.order_by("-departure_at")


class TripDetail(CompanyView, generics.RetrieveUpdateAPIView):
    serializer_class = TripSerializer

    def get_queryset(self):
        return trips_for(self.provider)

    def perform_update(self, serializer):
        trip = serializer.instance
        new_vehicle = serializer.validated_data.get("vehicle")
        if (
            new_vehicle
            and new_vehicle.id != trip.vehicle_id
            and trip.bookings.filter(status__in=["PENDING", "CONFIRMED"]).exists()
        ):
            raise ValidationError(
                {
                    "vehicle": "This trip already has bookings; the vehicle can't be changed."
                }
            )
        serializer.save()


class TripSeatMap(CompanyView, APIView):
    def get(self, request, pk):
        trip = get_object_or_404(Trip, pk=pk, vehicle__provider=request.provider)
        ensure_trip_seats(trip)
        now = timezone.now()
        seats = (
            trip.trip_seats.select_related("seat__vehicle", "booking__user")
            .prefetch_related("passengers")
            .order_by("seat__row", "seat__column")
        )
        out = []
        for ts in seats:
            st = ts.status
            if st == "HELD" and ts.held_until and ts.held_until <= now:
                st = "AVAILABLE"
            passenger = (
                next(iter(ts.passengers.all()), None)
                if st in ("BOOKED", "HELD")
                else None
            )
            out.append(
                {
                    "id": ts.id,
                    "seat_number": ts.seat.seat_number,
                    "row": ts.seat.row,
                    "column": ts.seat.column,
                    "aisle_after": ts.seat.vehicle.aisle_after,
                    "status": st,
                    "passenger": passenger.name if passenger else None,
                    "booking": (
                        ts.booking.code
                        if ts.booking_id and st in ("BOOKED", "HELD")
                        else None
                    ),
                }
            )
        return Response({"trip": trip.id, "vehicle": trip.vehicle.number, "seats": out})

    @transaction.atomic
    def post(self, request, pk):
        """Block or unblock seats (managers/owners). Seats that are held or booked can't be blocked."""
        trip = get_object_or_404(Trip, pk=pk, vehicle__provider=request.provider)
        ids, block = request.data.get("seat_ids") or [], bool(
            request.data.get("blocked", True)
        )
        if not isinstance(ids, list) or not ids:
            raise ValidationError({"seat_ids": "Select at least one seat."})
        seats = list(TripSeat.objects.select_for_update().filter(trip=trip, id__in=ids))
        if len(seats) != len(set(ids)):
            raise ValidationError("A selected seat does not belong to this trip.")
        now = timezone.now()
        for s in seats:
            live_hold = s.status == "HELD" and s.held_until and s.held_until > now
            if block and (s.status == "BOOKED" or live_hold):
                raise ValidationError(
                    f"Seat {s.seat.seat_number} is already booked or held."
                )
            if not block and s.status != "BLOCKED":
                raise ValidationError(f"Seat {s.seat.seat_number} is not blocked.")
        TripSeat.objects.filter(id__in=[s.id for s in seats]).update(
            status="BLOCKED" if block else "AVAILABLE", booking=None, held_until=None
        )
        return Response({"updated": len(seats), "blocked": block})


# ------------------------------------------------------------------ activities / packages / capacity
class ActivityList(CompanyView, generics.ListAPIView):
    serializer_class = ActivitySerializer

    def get_queryset(self):
        return Activity.objects.filter(provider=self.provider).order_by("name")


class PackageList(CompanyView, generics.ListAPIView):
    serializer_class = PackageSerializer

    def get_queryset(self):
        return Package.objects.filter(provider=self.provider).order_by("title")


class CapacityView(CompanyView, APIView):
    """Remaining places for non-seat services: activity time slots and package departures."""

    def get(self, request):
        now = timezone.now()
        slots = TimeSlot.objects.filter(
            activity__provider=request.provider, starts_at__gt=now
        ).select_related("activity")
        deps = Departure.objects.filter(
            package__provider=request.provider, start_date__gt=now.date()
        ).select_related("package")
        if request.query_params.get("activity"):
            slots = slots.filter(activity_id=request.query_params["activity"])
        if request.query_params.get("package"):
            deps = deps.filter(package_id=request.query_params["package"])
        return Response(
            {
                "slots": TimeSlotSerializer(slots[:200], many=True).data,
                "departures": DepartureSerializer(deps[:200], many=True).data,
            }
        )


# ------------------------------------------------------------------ bookings, customers, revenue, reviews
def filtered_bookings(provider, q):
    qs = (
        provider_bookings(provider)
        .select_related(
            "user",
            "trip__route",
            "trip__vehicle",
            "time_slot__activity",
            "departure__package",
        )
        .prefetch_related("passengers__trip_seat__seat", "payments")
        .order_by("-created_at")
    )
    if q.get("status"):
        qs = qs.filter(status=q["status"])
    if q.get("trip"):
        qs = qs.filter(trip_id=q["trip"])
    if q.get("vehicle"):
        qs = qs.filter(trip__vehicle_id=q["vehicle"])
    if q.get("date_from"):
        qs = qs.filter(created_at__date__gte=q["date_from"])
    if q.get("date_to"):
        qs = qs.filter(created_at__date__lte=q["date_to"])
    if q.get("search"):
        s = q["search"]
        qs = qs.filter(
            Q(code__icontains=s)
            | Q(passengers__name__icontains=s)
            | Q(user__first_name__icontains=s)
            | Q(user__last_name__icontains=s)
        ).distinct()
    return qs


class BookingList(CompanyView, generics.ListAPIView):
    serializer_class = BookingRowSerializer

    def get_queryset(self):
        return filtered_bookings(self.provider, self.request.query_params)


class BookingDetail(CompanyView, generics.RetrieveAPIView):
    serializer_class = BookingRowSerializer
    lookup_field = "code"

    def get_queryset(self):
        return filtered_bookings(self.provider, {})


class CustomerList(CompanyView, APIView):
    """Customers who booked with this company: masked contact details and totals only."""

    def get(self, request):
        rows = (
            provider_bookings(request.provider)
            .filter(status="CONFIRMED")
            .values("user_id", "user__first_name", "user__last_name", "user__email")
            .annotate(bookings=Count("id"), spent=Sum("total_amount"))
            .order_by("-spent")[:200]
        )
        return Response(
            [
                {
                    "name": f"{r['user__first_name']} {r['user__last_name']}".strip(),
                    "email": mask_email(r["user__email"]),
                    "bookings": r["bookings"],
                    "total_spent": r["spent"],
                }
                for r in rows
            ]
        )


class RevenueView(CompanyView, APIView):
    allowed_roles = MANAGERS

    def get(self, request):
        group = request.query_params.get("group", "day")
        start = period_start(request.query_params.get("period", "90d"))
        trunc = TruncMonth if group == "month" else TruncDate
        paid = Payment.objects.filter(
            booking__in=provider_bookings(request.provider),
            status="SUCCESS",
            paid_at__gte=start,
        )
        rows = (
            paid.annotate(d=trunc("paid_at"))
            .values("d")
            .annotate(revenue=Sum("amount"), n=Count("id"))
            .order_by("d")
        )
        refunds = Refund.objects.filter(
            payment__booking__in=provider_bookings(request.provider),
            status__in=["APPROVED", "COMPLETED"],
            created_at__gte=start,
        ).aggregate(t=Sum("amount"))["t"] or Decimal("0")
        gross = paid.aggregate(t=Sum("amount"))["t"] or Decimal("0")
        return Response(
            {
                "rows": [
                    {"period": r["d"], "revenue": r["revenue"], "payments": r["n"]}
                    for r in rows
                ],
                "gross": gross,
                "refunded": refunds,
                "net": gross - refunds,
            }
        )


class ReviewList(CompanyView, APIView):
    def get(self, request):
        p = request.provider
        pairs = [
            (p, [p.id]),
            (Vehicle, list(p.vehicles.values_list("id", flat=True))),
            (Activity, list(p.activities.values_list("id", flat=True))),
            (Package, list(p.packages.values_list("id", flat=True))),
        ]
        q = Q(pk__in=[])
        for model, ids in pairs:
            m = model if isinstance(model, type) else type(model)
            q |= Q(content_type=ContentType.objects.get_for_model(m), object_id__in=ids)
        reviews = Review.objects.filter(q, is_approved=True).select_related("user")[
            :100
        ]
        return Response(
            [
                {
                    "id": r.id,
                    "rating": r.rating,
                    "title": r.title,
                    "comment": r.comment,
                    "created_at": r.created_at,
                    "author": f"{r.user.first_name} {r.user.last_name[:1]}.".strip(),
                }
                for r in reviews
            ]
        )


class CompanyProfile(CompanyView, generics.RetrieveUpdateAPIView):
    serializer_class = CompanyProfileSerializer
    parser_classes = [JSONParser, FormParser, MultiPartParser]

    def get_object(self):
        return self.provider

    def update(self, request, *args, **kwargs):
        if request.membership.role != "OWNER":
            raise ValidationError(
                "Only the company owner can change the company profile."
            )
        return super().update(request, *args, **kwargs)
