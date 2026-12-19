from datetime import timedelta

from django.contrib.contenttypes.models import ContentType
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from activities.models import Activity, TimeSlot
from bookings.models import Booking
from catalog.models import FAQ, Airport, CancellationRule, Destination, Facility, GalleryImage, Review
from packages.models import ItineraryDay, Package
from providers.models import ServiceProvider
from transport.models import FlightDetail, Route, Seat, Trip, TripStop, Vehicle

PASSWORD = "Str0ng-Pass-9981"


def make_provider(owner, kind, name):
    return ServiceProvider.objects.create(name=name, provider_type=kind, registration_number=name, email="e@x.com",
                                          phone="01", address="x", status="APPROVED", created_by=owner)


class CatalogTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(email="u@x.com", first_name="Sita", last_name="Rai", password=PASSWORD)
        self.paraglide = make_provider(self.user, "PARAGLIDING", "Sky Co")
        self.pokhara = Destination.objects.create(name="Pokhara", short_description="Lakeside city", is_featured=True)
        GalleryImage.objects.create(content_object=self.pokhara, image="gallery/a.jpg", is_cover=True)
        self.activity = Activity.objects.create(
            provider=self.paraglide, name="Sarangkot flight", activity_type="PARAGLIDING", location="Sarangkot",
            price=7500, duration_minutes=30, destination=self.pokhara, highlights="Lake views\nTandem pilot",
        )
        self.slot = TimeSlot.objects.create(activity=self.activity, starts_at=timezone.now() + timedelta(days=2), capacity=5)
        FAQ.objects.create(content_object=self.activity, question="Is it safe?", answer="Yes.")

    def test_destination_slug_cover_and_related(self):
        self.assertEqual(self.pokhara.slug, "pokhara")
        data = self.client.get("/catalog/destinations/pokhara/").data
        self.assertTrue(data["cover"].endswith("/media/gallery/a.jpg"))
        self.assertEqual(data["activities"][0]["name"], "Sarangkot flight")
        self.assertEqual(len(self.client.get("/catalog/destinations/?featured=true").data["results"]), 1)

    def test_only_one_cover_image_per_object(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            GalleryImage.objects.create(content_object=self.pokhara, image="gallery/b.jpg", is_cover=True)

    def test_activity_detail_has_lists_faqs_and_cover(self):
        data = self.client.get(f"/activities/{self.activity.id}/").data
        self.assertEqual(data["highlights"], ["Lake views", "Tandem pilot"])
        self.assertEqual(data["faqs"][0]["question"], "Is it safe?")
        self.assertEqual(data["destination_name"], "Pokhara")
        self.assertEqual(self.client.get("/activities/?destination=pokhara").data["count"], 1)

    def test_review_needs_confirmed_booking_then_approval(self):
        self.client.force_authenticate(self.user)
        body = {"target": "activity", "id": self.activity.id, "rating": 5, "comment": "Great"}
        self.assertEqual(self.client.post("/catalog/reviews/", body, format="json").status_code, 400)
        Booking.objects.create(user=self.user, time_slot=self.slot, quantity=1, total_amount=7500, status="CONFIRMED")
        self.assertEqual(self.client.post("/catalog/reviews/", body, format="json").status_code, 201)
        self.assertEqual(self.client.post("/catalog/reviews/", body, format="json").status_code, 400)
        self.assertIsNone(self.client.get(f"/activities/{self.activity.id}/").data["rating_avg"])
        Review.objects.update(is_approved=True)
        data = self.client.get(f"/activities/{self.activity.id}/").data
        self.assertEqual((data["rating_avg"], data["rating_count"]), (5.0, 1))
        self.assertEqual(data["reviews"][0]["author"], "Sita R.")

    def test_package_detail_itinerary(self):
        pkg = Package.objects.create(provider=self.paraglide, title="Pokhara getaway", description="x", days=2, price=9000,
                                     inclusions="Hotel\nBreakfast")
        pkg.destinations.add(self.pokhara)
        ItineraryDay.objects.create(package=pkg, day_number=1, title="Arrive", description="Check in")
        data = self.client.get(f"/packages/{pkg.id}/").data
        self.assertEqual((data["inclusions"], data["itinerary"][0]["title"]), (["Hotel", "Breakfast"], "Arrive"))
        self.assertEqual(data["destinations"], ["Pokhara"])


class TransportDetailTests(APITestCase):
    def setUp(self):
        cache.clear()
        owner = User.objects.create_user(email="o@x.com", first_name="O", last_name="W", password=PASSWORD)
        self.air = make_provider(owner, "FLIGHT", "Air Co")
        self.bus = make_provider(owner, "BUS", "Bus Co")
        wifi = Facility.objects.create(name="WiFi", category="VEHICLE", icon="wifi")
        self.plane = Vehicle.objects.create(provider=self.air, number="9N-AAA", vehicle_type="Turboprop",
                                            total_seats=2, model_name="ATR 72", manufacture_year=2015)
        self.plane.facilities.add(wifi)
        GalleryImage.objects.create(content_object=self.plane, image="gallery/plane.jpg", is_cover=True)
        self.coach = Vehicle.objects.create(provider=self.bus, number="LU 1", vehicle_type="Deluxe", total_seats=4)
        for r, c in [(1, 1), (1, 2)]:
            Seat.objects.create(vehicle=self.plane, seat_number=f"A{c}", row=r, column=c)
        self.start = timezone.now() + timedelta(days=1)
        self.flight = self.trip("FLIGHT", self.plane)
        self.trip("BUS", self.coach)
        ktm = Airport.objects.create(code="KTM", name="Tribhuvan", city="Kathmandu")
        pkr = Airport.objects.create(code="PKR", name="Pokhara Intl", city="Pokhara")
        FlightDetail.objects.create(trip=self.flight, flight_number="U4 101", origin_airport=ktm, destination_airport=pkr)
        TripStop.objects.create(trip=self.flight, stop_type="BOARDING", name="Gate 2", at=self.start)
        CancellationRule.objects.create(provider=self.air, hours_before=24, refund_percent=80)

    def trip(self, mode, vehicle):
        route = Route.objects.create(origin="Kathmandu", destination="Pokhara", mode=mode)
        return Trip.objects.create(route=route, vehicle=vehicle, departure_at=self.start,
                                   arrival_at=self.start + timedelta(hours=1), fare=5000)

    def test_flight_search_only_returns_flights(self):
        results = self.client.get("/transport/flights/").data["results"]
        self.assertEqual([r["flight_number"] for r in results], ["U4 101"])
        self.assertEqual(results[0]["facilities"], ["WiFi"])
        self.assertTrue(results[0]["vehicle_image"].endswith("plane.jpg"))
        self.assertEqual(len(self.client.get("/transport/buses/").data["results"]), 1)

    def test_trip_detail(self):
        data = self.client.get(f"/transport/trips/{self.flight.id}/").data
        self.assertEqual(data["flight"]["origin_airport"], "Kathmandu (KTM)")
        self.assertEqual(data["vehicle_details"]["model_name"], "ATR 72")
        self.assertEqual(data["boarding_points"][0]["name"], "Gate 2")
        self.assertEqual(data["cancellation_rules"], [{"hours_before": 24, "refund_percent": 80}])
