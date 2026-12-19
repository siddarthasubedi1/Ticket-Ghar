from django.core.cache import cache
from rest_framework.test import APITestCase

from accounts.models import User
from providers.models import ServiceProvider


class PublicProviderTests(APITestCase):
    def test_public_list_hides_private_fields_and_filters(self):
        cache.clear()
        owner = User.objects.create_user(email="o@x.com", first_name="O", last_name="W", password="Str0ng-Pass-9981")
        for name, kind, status in [("Bus Co", "BUS", "APPROVED"), ("Air Co", "FLIGHT", "APPROVED"), ("Hidden", "BUS", "PENDING")]:
            ServiceProvider.objects.create(name=name, provider_type=kind, registration_number=name, email="e@x.com",
                                           phone="01", address="x", status=status, created_by=owner)
        data = self.client.get("/providers/public/?type=BUS").data
        self.assertEqual([p["name"] for p in data["results"]], ["Bus Co"])
        self.assertNotIn("registration_number", data["results"][0])
