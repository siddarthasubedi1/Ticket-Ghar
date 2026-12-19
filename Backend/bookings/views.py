from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from transport.models import Trip

from .models import Booking, Passenger, TripSeat
from .serializers import BookingSerializer, HoldSerializer, TripSeatSerializer
from .services import cancel_booking, release_expired_holds

HOLD_MINUTES = 10
MAX_UNPAID_BOOKINGS = 3


def get_open_trip(trip_id):
    return get_object_or_404(
        Trip,
        id=trip_id,
        status=Trip.Status.SCHEDULED,
        departure_at__gt=timezone.now(),
        vehicle__provider__status="APPROVED",
    )


def my_bookings(user):
    return (
        Booking.objects.filter(user=user)
        .select_related("trip__route", "trip__vehicle__provider")
        .prefetch_related("passengers__trip_seat__seat")
    )


class TripSeatListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, trip_id):
        trip = get_open_trip(trip_id)
        seats = trip.trip_seats.select_related("seat").order_by("seat__row", "seat__column")
        return Response(TripSeatSerializer(seats, many=True).data)


class HoldSeatsView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = HoldSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        passengers = serializer.validated_data["passengers"]
        trip = get_open_trip(serializer.validated_data["trip_id"])

        ids = [p["trip_seat_id"] for p in passengers]
        if len(ids) != len(set(ids)):
            raise ValidationError("Each passenger needs a different seat.")

        release_expired_holds()

        # A new hold replaces this user's earlier unpaid hold on the same trip.
        for old in Booking.objects.select_for_update().filter(
            user=request.user, trip=trip, status=Booking.Status.PENDING
        ):
            cancel_booking(old)
        if Booking.objects.filter(user=request.user, status=Booking.Status.PENDING).count() >= MAX_UNPAID_BOOKINGS:
            raise ValidationError(f"You already have {MAX_UNPAID_BOOKINGS} unpaid bookings. Pay or cancel one first.")

        # Lock these rows so two people can't take the same seat.
        seats = list(TripSeat.objects.select_for_update().filter(trip=trip, id__in=ids).order_by("id"))
        if len(seats) != len(ids):
            raise ValidationError("A selected seat doesn't belong to this trip.")
        if any(s.status != TripSeat.Status.AVAILABLE for s in seats):
            raise ValidationError("A selected seat is already taken.")

        expires_at = timezone.now() + timedelta(minutes=HOLD_MINUTES)
        booking = Booking.objects.create(
            user=request.user, trip=trip, quantity=len(ids),
            total_amount=trip.fare * len(ids), expires_at=expires_at,
        )
        TripSeat.objects.filter(id__in=ids).update(status="HELD", booking=booking, held_until=expires_at)
        Passenger.objects.bulk_create([Passenger(booking=booking, **p) for p in passengers])

        return Response(
            {"code": booking.code, "total_amount": booking.total_amount, "expires_at": expires_at},
            status=201,
        )


class MyBookingsView(ListAPIView):
    serializer_class = BookingSerializer

    def get_queryset(self):
        return my_bookings(self.request.user)


class BookingDetailView(RetrieveAPIView):
    serializer_class = BookingSerializer
    lookup_field = "code"

    def get_queryset(self):
        return my_bookings(self.request.user)


class CancelBookingView(APIView):
    @transaction.atomic
    def post(self, request, code):
        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("trip"), code=code, user=request.user
        )
        if booking.status not in (Booking.Status.PENDING, Booking.Status.CONFIRMED):
            raise ValidationError("This booking can't be cancelled.")
        if booking.trip and booking.trip.departure_at <= timezone.now():
            raise ValidationError("This trip has already departed.")
        cancel_booking(booking)
        return Response({"code": booking.code, "status": booking.status})
