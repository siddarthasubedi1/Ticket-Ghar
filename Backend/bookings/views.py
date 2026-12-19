from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from transport.models import Trip

from .models import Booking, Passenger, TripSeat
from .serializers import HoldSerializer, TripSeatSerializer


def get_open_trip(trip_id):
    return get_object_or_404(
        Trip,
        id=trip_id,
        status=Trip.Status.SCHEDULED,
        departure_at__gt=timezone.now(),
        vehicle__provider__status="APPROVED",
    )


class TripSeatListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, trip_id):
        trip = get_open_trip(trip_id)
        # Creates any missing seat rows for this trip.
        TripSeat.objects.bulk_create(
            [TripSeat(trip=trip, seat=seat) for seat in trip.vehicle.seats.all()],
            ignore_conflicts=True,
        )
        seats = trip.trip_seats.select_related("seat").order_by(
            "seat__row", "seat__column"
        )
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

        # Lock these rows so two people can't take the same seat.
        seats = list(
            TripSeat.objects.select_for_update()
            .filter(trip=trip, id__in=ids)
            .order_by("id")
        )
        if len(seats) != len(ids):
            raise ValidationError("A selected seat doesn't belong to this trip.")

        now = timezone.now()
        for seat in seats:
            if seat.status == "BOOKED" or (
                seat.status == "HELD" and seat.held_until > now
            ):
                raise ValidationError("A selected seat is already taken.")

        # Expire old bookings and free all their seats.
        old_ids = [s.booking_id for s in seats if s.booking_id]
        Booking.objects.filter(id__in=old_ids, status="PENDING").update(
            status="EXPIRED"
        )
        TripSeat.objects.filter(booking_id__in=old_ids, status="HELD").update(
            status="AVAILABLE", booking=None, held_until=None
        )

        expires_at = now + timedelta(minutes=10)
        booking = Booking.objects.create(
            user=request.user,
            trip=trip,
            quantity=len(ids),
            total_amount=trip.fare * len(ids),
            expires_at=expires_at,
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
