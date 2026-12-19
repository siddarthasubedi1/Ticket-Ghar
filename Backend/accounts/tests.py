from django.core.cache import cache
from rest_framework.test import APITestCase

from .models import User

PASSWORD = "Str0ng-Pass-9981"


class AuthTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(email="a@x.com", first_name="A", last_name="B", password=PASSWORD)

    def login(self, email="a@x.com", password=PASSWORD):
        return self.client.post("/accounts/login/", {"email": email, "password": password}, format="json")

    def test_register_rejects_bad_phone(self):
        body = {"email": "n@x.com", "first_name": "N", "last_name": "M", "password": PASSWORD,
                "password2": PASSWORD, "terms_condition": True, "phone": "12345"}
        self.assertEqual(self.client.post("/accounts/register/", body, format="json").status_code, 400)
        body["phone"] = "9712345678"
        self.assertEqual(self.client.post("/accounts/register/", body, format="json").status_code, 201)

    def test_refresh_and_logout(self):
        tokens = self.login().data["tokens"]
        res = self.client.post("/accounts/token/refresh/", {"refresh": tokens["refresh"]}, format="json")
        self.assertEqual(res.status_code, 200)
        new_refresh = res.data["refresh"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        self.assertEqual(self.client.post("/accounts/logout/", {"refresh": new_refresh}, format="json").status_code, 200)
        self.assertEqual(self.client.post("/accounts/token/refresh/", {"refresh": new_refresh}, format="json").status_code, 401)

    def test_temporary_password_blocks_other_apis(self):
        self.user.must_change_password = True
        self.user.save()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.login().data['tokens']['access']}")
        self.assertEqual(self.client.get("/accounts/profile/").status_code, 200)
        self.assertEqual(self.client.get("/bookings/my/").status_code, 403)

    def test_password_change_revokes_old_tokens(self):
        access = self.login().data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        body = {"old_password": PASSWORD, "password": "An0ther-Pass-7741", "password2": "An0ther-Pass-7741"}
        self.assertEqual(self.client.post("/accounts/change-password/", body, format="json").status_code, 200)
        self.assertEqual(self.client.get("/accounts/profile/").status_code, 401)
