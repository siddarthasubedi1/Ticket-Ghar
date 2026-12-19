from datetime import timedelta

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from bookings.models import Booking, TripSeat
from bookings.services import release_expired_holds
from providers.models import ServiceProvider
from transport.models import Route, Seat, Trip, Vehicle

PASSWORD = "Str0ng-Pass-9981"


class SeatHoldTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.alice = User.objects.create_user(email="alice@x.com", first_name="A", last_name="L", password=PASSWORD)
        self.bob = User.objects.create_user(email="bob@x.com", first_name="B", last_name="O", password=PASSWORD)
        provider = ServiceProvider.objects.create(
            name="Test Yatayat", provider_type="BUS", registration_number="T-1", email="t@x.com",
            phone="01", address="x", status="APPROVED", created_by=self.alice)
        self.vehicle = Vehicle.objects.create(provider=provider, number="LU 1", vehicle_type="Deluxe", total_seats=4)
        for n, (r, c) in enumerate([(1, 1), (1, 2), (2, 1), (2, 2)]):
            Seat.objects.create(vehicle=self.vehicle, seat_number=f"S{n}", row=r, column=c)
        self.route = Route.objects.create(origin="Butwal", destination="Kathmandu", mode="BUS")
        self.trip = self.new_trip()

    def new_trip(self):
        start = timezone.now() + timedelta(days=1)
        return Trip.objects.create(route=self.route, vehicle=self.vehicle, departure_at=start,
                                   arrival_at=start + timedelta(hours=8), fare=1000)

    def hold(self, user, trip, seat_ids):
        self.client.force_authenticate(user)
        body = {"trip_id": trip.id, "passengers": [
            {"trip_seat_id": i, "name": "Ram", "age": 30, "gender": "M", "phone": "9800000000"} for i in seat_ids]}
        return self.client.post("/bookings/hold/", body, format="json")

    def seat_ids(self, trip):
        return list(trip.trip_seats.order_by("id").values_list("id", flat=True))

    def test_trip_creation_makes_seats(self):
        self.assertEqual(self.trip.trip_seats.count(), 4)
        self.assertEqual(len(self.client.get(f"/bookings/trips/{self.trip.id}/seats/").data), 4)

    def test_taken_seat_cannot_be_held_twice(self):
        seat = self.seat_ids(self.trip)[0]
        self.assertEqual(self.hold(self.alice, self.trip, [seat]).status_code, 201)
        self.assertEqual(self.hold(self.bob, self.trip, [seat]).status_code, 400)

    def test_expired_hold_frees_seat(self):
        seat = self.seat_ids(self.trip)[0]
        self.hold(self.alice, self.trip, [seat])
        Booking.objects.update(expires_at=timezone.now() - timedelta(minutes=1))
        TripSeat.objects.update(held_until=timezone.now() - timedelta(minutes=1))
        self.assertEqual(self.hold(self.bob, self.trip, [seat]).status_code, 201)
        self.assertEqual(Booking.objects.filter(status="EXPIRED").count(), 1)

    def test_new_hold_replaces_users_old_hold(self):
        a, b = self.seat_ids(self.trip)[:2]
        self.hold(self.alice, self.trip, [a])
        self.assertEqual(self.hold(self.alice, self.trip, [b]).status_code, 201)
        self.assertEqual(TripSeat.objects.filter(status="HELD").count(), 1)

    def test_unpaid_booking_limit(self):
        trips = [self.trip] + [self.new_trip() for _ in range(3)]
        codes = [self.hold(self.alice, t, [self.seat_ids(t)[0]]).status_code for t in trips]
        self.assertEqual(codes, [201, 201, 201, 400])

    def test_cancel_frees_seats_and_my_bookings_is_private(self):
        seat = self.seat_ids(self.trip)[0]
        code = self.hold(self.alice, self.trip, [seat]).data["code"]
        self.assertEqual(len(self.client.get("/bookings/my/").data["results"]), 1)
        self.client.force_authenticate(self.bob)
        self.assertEqual(len(self.client.get("/bookings/my/").data["results"]), 0)
        self.assertEqual(self.client.post(f"/bookings/{code}/cancel/").status_code, 404)
        self.client.force_authenticate(self.alice)
        self.assertEqual(self.client.post(f"/bookings/{code}/cancel/").status_code, 200)
        self.assertEqual(self.hold(self.bob, self.trip, [seat]).status_code, 201)

    def test_command_helper_expires_holds(self):
        self.hold(self.alice, self.trip, [self.seat_ids(self.trip)[0]])
        Booking.objects.update(expires_at=timezone.now() - timedelta(minutes=1))
        self.assertEqual(release_expired_holds(), 1)
