from datetime import timedelta
from unittest.mock import patch

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import User
from bookings.models import Booking, TripSeat
from payments import services
from payments.models import Payment, Refund
from providers.models import ProviderMembership, ServiceProvider
from transport.models import Route, Seat, Trip, Vehicle

PASSWORD = "Str0ng-Pass-9981"


@override_settings(ESEWA_PRODUCT_CODE="TEST", ESEWA_SECRET_KEY="test-key", MEDIA_ROOT="/tmp/ticketghar-test-media")
class MoneyAndOperatorTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.customer = User.objects.create_user(email="c@x.com", first_name="C", last_name="U", password=PASSWORD)
        self.owner = User.objects.create_user(email="o@x.com", first_name="O", last_name="W", password=PASSWORD)
        self.provider = ServiceProvider.objects.create(
            name="Bus", provider_type="BUS", registration_number="1", email="a@x.com", phone="1",
            address="x", status="APPROVED", created_by=self.owner)
        ProviderMembership.objects.create(user=self.owner, provider=self.provider, role="OWNER")
        self.vehicle = Vehicle.objects.create(provider=self.provider, number="N1", vehicle_type="Deluxe", total_seats=4)
        for i in range(4):
            Seat.objects.create(vehicle=self.vehicle, seat_number=f"S{i}", row=1, column=i + 1)
        route = Route.objects.create(origin="Butwal", destination="Pokhara", mode="BUS")
        start = timezone.now() + timedelta(days=3)
        self.trip = Trip.objects.create(route=route, vehicle=self.vehicle, departure_at=start,
                                        arrival_at=start + timedelta(hours=6), fare=1000)

    def hold(self):
        self.client.force_authenticate(self.customer)
        seat = self.trip.trip_seats.filter(status="AVAILABLE").first()
        body = {"trip_id": self.trip.id, "passengers": [{"trip_seat_id": seat.id, "name": "Ram", "age": 30, "gender": "M"}]}
        return Booking.objects.get(code=self.client.post("/bookings/hold/", body, format="json").data["code"])

    def complete(self, payment):
        reply = {"status": "COMPLETE", "total_amount": "1000.00", "ref_id": payment.reference + "-ok"}
        with patch("payments.gateways.esewa_status", return_value=reply):
            return services.verify_payment(payment.pk)[1]

    def test_second_successful_payment_is_refunded_once(self):
        booking = self.hold()
        first, _ = services.initiate_payment(booking, "ESEWA")
        second, _ = services.initiate_payment(booking, "ESEWA")
        self.assertEqual(self.complete(second), "confirmed")
        self.assertEqual(self.complete(first), "duplicate_refund")
        self.complete(first)
        self.assertEqual(Refund.objects.get().payment_id, first.pk)

    def test_reconcile_finds_payment_made_on_superseded_attempt(self):
        booking = self.hold()
        first, _ = services.initiate_payment(booking, "ESEWA")
        services.initiate_payment(booking, "CASH")
        reply = {"status": "COMPLETE", "total_amount": "1000.00", "ref_id": "late"}
        with patch("payments.gateways.esewa_status", return_value=reply):
            services.reconcile_pending()
        first.refresh_from_db()
        self.assertEqual(first.status, "SUCCESS")
        self.assertEqual(Payment.objects.get(gateway="CASH").status, "CANCELLED")

    def test_payment_after_customer_cancels_is_refunded_not_revived(self):
        booking = self.hold()
        payment, _ = services.initiate_payment(booking, "ESEWA")
        self.client.post(f"/bookings/{booking.code}/cancel/")
        self.assertEqual(self.complete(payment), "needs_refund")
        booking.refresh_from_db()
        self.assertEqual(booking.status, "CANCELLED")
        self.assertEqual(Refund.objects.get().amount, 1000)

    def test_cancelling_a_trip_refunds_in_full(self):
        booking = self.hold()
        payment, _ = services.initiate_payment(booking, "ESEWA")
        self.complete(payment)
        self.client.force_authenticate(self.owner)
        res = self.client.patch(f"/company/trips/{self.trip.id}/", {"status": "CANCELLED"}, format="json")
        self.assertEqual(res.status_code, 200)
        booking.refresh_from_db()
        self.assertEqual(booking.status, "CANCELLED")
        self.assertEqual((Refund.objects.get().amount, Refund.objects.get().percent), (1000, 100))
        self.assertFalse(TripSeat.objects.filter(status="BOOKED").exists())
        res = self.client.patch(f"/company/trips/{self.trip.id}/", {"status": "SCHEDULED"}, format="json")
        self.assertEqual(res.status_code, 400)

    def test_full_refund_is_subtracted_once(self):
        booking = self.hold()
        payment, _ = services.initiate_payment(booking, "ESEWA")
        self.complete(payment)
        Payment.objects.filter(pk=payment.pk).update(status="REFUNDED")
        Refund.objects.create(payment=payment, amount=1000, status="COMPLETED")
        self.client.force_authenticate(self.owner)
        data = self.client.get("/company/revenue/").data
        self.assertEqual((data["gross"], data["refunded"], data["net"]), (1000, 1000, 0))

    def test_photo_upload_rejects_non_images(self):
        self.client.force_authenticate(self.owner)
        fake = SimpleUploadedFile("x.html", b"<script>alert(1)</script>", content_type="image/png")
        res = self.client.post(f"/company/vehicles/{self.vehicle.id}/photos/", {"image": fake}, format="multipart")
        self.assertEqual(res.status_code, 400)

    def test_bad_filters_and_layout_change_are_rejected(self):
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get("/company/bookings/?date_from=abc").status_code, 400)
        self.assertEqual(self.client.get("/company/bookings/?vehicle=abc").status_code, 400)
        res = self.client.patch(f"/company/vehicles/{self.vehicle.id}/", {"total_seats": 40}, format="json")
        self.assertEqual(res.status_code, 400)
