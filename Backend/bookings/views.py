import io

from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsPlatformAdmin
from activities.models import TimeSlot
from packages.models import Departure
from transport.models import Trip

from django.conf import settings
from django.contrib.auth import get_user_model
from datetime import timedelta
from django.core import signing

from .models import Booking, Passenger, TripSeat
from .serializers import (
    BookingSerializer,
    CapacityHoldSerializer,
    HoldSerializer,
    TripSeatSerializer,
)
from .services import (
    cancel_booking,
    ensure_trip_seats,
    hold_capacity,
    make_ticket_token,
    read_ticket_token,
    release_expired_holds,
)

HOLD_MINUTES = settings.SEAT_HOLD_MINUTES
MAX_UNPAID_BOOKINGS = settings.MAX_UNPAID_BOOKINGS


def get_open_trip(trip_id):
    return get_object_or_404(
        Trip,
        id=trip_id,
        status=Trip.Status.SCHEDULED,
        departure_at__gt=timezone.now(),
        vehicle__provider__status="APPROVED",
        vehicle__status="ACTIVE",
    )


def my_bookings(user):
    return (
        Booking.objects.filter(user=user)
        .select_related(
            "trip__route",
            "trip__vehicle__provider",
            "time_slot__activity__provider",
            "departure__package__provider",
        )
        .prefetch_related("passengers__trip_seat__seat", "payments__refunds")
    )


def check_unpaid_limit(user):
    """Call inside a transaction: the user row lock stops parallel requests slipping past the limit."""
    get_user_model().objects.select_for_update().get(pk=user.pk)
    release_expired_holds()
    if (
        Booking.objects.filter(user=user, status=Booking.Status.PENDING).count()
        >= MAX_UNPAID_BOOKINGS
    ):
        raise ValidationError(
            f"You already have {MAX_UNPAID_BOOKINGS} unpaid bookings. Pay or cancel one first."
        )


class TripSeatListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, trip_id):
        trip = get_open_trip(trip_id)
        # Seats are created lazily so trips made before seats existed still work.
        if trip.trip_seats.count() < trip.vehicle.seats.count():
            ensure_trip_seats(trip)
        seats = trip.trip_seats.select_related("seat__vehicle").order_by(
            "seat__row", "seat__column"
        )
        return Response(TripSeatSerializer(seats, many=True).data)


class HoldSeatsView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = HoldSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        passengers = data["passengers"]
        trip = get_open_trip(data["trip_id"])

        ids = [p["trip_seat_id"] for p in passengers]
        if len(ids) != len(set(ids)):
            raise ValidationError("Each passenger needs a different seat.")

        release_expired_holds()

        # A new hold replaces this user's earlier unpaid hold on the same trip.
        for old in Booking.objects.select_for_update().filter(
            user=request.user, trip=trip, status=Booking.Status.PENDING
        ):
            cancel_booking(old, by=request.user, reason="Replaced by a new hold")
        check_unpaid_limit(request.user)

        # Lock these rows so two people can't take the same seat.
        seats = list(
            TripSeat.objects.select_for_update()
            .filter(trip=trip, id__in=ids)
            .order_by("id")
        )
        if len(seats) != len(ids):
            raise ValidationError("A selected seat doesn't belong to this trip.")
        if any(s.status != TripSeat.Status.AVAILABLE for s in seats):
            raise ValidationError("A selected seat is already taken.")

        expires_at = timezone.now() + timedelta(minutes=HOLD_MINUTES)
        booking = Booking.objects.create(
            user=request.user,
            trip=trip,
            quantity=len(ids),
            total_amount=trip.fare * len(ids),
            expires_at=expires_at,
            contact_email=data.get("contact_email") or request.user.email,
            contact_phone=data.get("contact_phone") or request.user.phone,
        )
        TripSeat.objects.filter(id__in=ids).update(
            status="HELD", booking=booking, held_until=expires_at
        )
        Passenger.objects.bulk_create(
            [Passenger(booking=booking, **p) for p in passengers]
        )
        return Response(
            {
                "code": booking.code,
                "total_amount": booking.total_amount,
                "expires_at": expires_at,
            },
            status=201,
        )


class HoldCapacityView(APIView):
    """Reserve places for an activity time slot or package departure."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CapacityHoldSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        now = timezone.now()
        slot = departure = None
        if data.get("time_slot_id"):
            slot = get_object_or_404(
                TimeSlot.objects.select_related("activity__provider"),
                pk=data["time_slot_id"],
                starts_at__gt=now,
                activity__is_active=True,
                activity__provider__status="APPROVED",
            )
        else:
            departure = get_object_or_404(
                Departure.objects.select_related("package__provider"),
                pk=data["departure_id"],
                start_date__gt=timezone.localdate(),
                package__is_active=True,
                package__provider__status="APPROVED",
            )
        passengers = data["passengers"]
        if (
            slot
            and slot.activity.min_age
            and any(p["age"] < slot.activity.min_age for p in passengers)
        ):
            raise ValidationError(f"Minimum age is {slot.activity.min_age}.")
        if (
            slot
            and slot.activity.max_weight_kg
            and any(
                p.get("weight_kg") is None or p["weight_kg"] > slot.activity.max_weight_kg for p in passengers
            )
        ):
            raise ValidationError(
                f"Give each traveller's weight. The maximum is {slot.activity.max_weight_kg} kg."
            )
        with transaction.atomic():
            check_unpaid_limit(request.user)
            try:
                booking = hold_capacity(
                    request.user,
                    time_slot=slot,
                    departure=departure,
                    quantity=len(passengers),
                    passengers=passengers,
                    contact_email=data.get("contact_email", ""),
                    contact_phone=data.get("contact_phone", ""),
                )
            except ValueError as exc:
                raise ValidationError(str(exc))
        return Response(
            {
                "code": booking.code,
                "total_amount": booking.total_amount,
                "expires_at": booking.expires_at,
            },
            status=201,
        )


class MyBookingsView(ListAPIView):
    serializer_class = BookingSerializer

    def get_queryset(self):
        release_expired_holds()
        return my_bookings(self.request.user)


class BookingDetailView(RetrieveAPIView):
    serializer_class = BookingSerializer
    lookup_field = "code"

    def get_queryset(self):
        return my_bookings(self.request.user)


class CancelBookingView(APIView):
    def post(self, request, code):
        booking = get_object_or_404(Booking, code=code, user=request.user)
        try:
            refund = cancel_booking(
                booking,
                by=request.user,
                reason=str(request.data.get("reason") or "Cancelled by customer")[:255],
            )
        except ValueError as exc:
            raise ValidationError(str(exc))
        booking.refresh_from_db()
        body = {"code": booking.code, "status": booking.status, "refund": None}
        if refund:
            body["refund"] = {
                "amount": refund.amount,
                "percent": refund.percent,
                "status": refund.status,
            }
        return Response(body)


class TicketView(APIView):
    """Digital ticket for a confirmed booking (owner only)."""

    def get(self, request, code):
        booking = get_object_or_404(my_bookings(request.user), code=code)
        if booking.status != Booking.Status.CONFIRMED:
            raise ValidationError(
                "A ticket is available once the booking is confirmed and paid."
            )
        data = BookingSerializer(booking).data
        token = make_ticket_token(booking)
        return Response(
            {
                **data,
                "ticket_token": token,
                "qr_url": f"/bookings/{booking.code}/ticket/qr/",
            }
        )


class TicketQRView(APIView):
    def get(self, request, code):
        import qrcode

        booking = get_object_or_404(
            Booking, code=code, user=request.user, status=Booking.Status.CONFIRMED
        )
        image = qrcode.make(make_ticket_token(booking), box_size=8, border=2)
        buffer = io.BytesIO()
        image.save(buffer, format="PNG")
        return HttpResponse(buffer.getvalue(), content_type="image/png")


class VerifyTicketView(APIView):
    """Admin scan: verifies a QR token and reports the booking."""

    permission_classes = [IsPlatformAdmin]

    def post(self, request):
        try:
            booking = read_ticket_token(request.data.get("token", ""))
        except (signing.BadSignature, Booking.DoesNotExist):
            return Response({"valid": False, "detail": "Invalid ticket."}, status=400)
        return Response(
            {
                "valid": booking.status == Booking.Status.CONFIRMED,
                "code": booking.code,
                "status": booking.status,
                "passengers": [p.name for p in booking.passengers.all()],
                "quantity": booking.quantity,
            }
        )
