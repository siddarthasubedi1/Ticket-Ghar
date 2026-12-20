from django import forms
from django.contrib.auth import get_user_model

from accounts.validators import phone_validator

from .models import ServiceProvider

User = get_user_model()

PROVIDER_FIELDS = (
    "name", "provider_type", "registration_number", "email", "phone", "address", "website", "tagline", "description",
    "operating_locations", "logo", "cover_image", "amenities", "other_amenity_details",
)


class ServiceProviderCreateForm(forms.ModelForm):
    """Admin-only form: company details plus its first owner. A new company starts PENDING."""

    owner_email = forms.EmailField(label="Owner email")
    owner_first_name = forms.CharField(max_length=150, required=False)
    owner_last_name = forms.CharField(max_length=150, required=False)
    owner_phone = forms.CharField(max_length=10, required=False, validators=[phone_validator])
    owner_designation = forms.CharField(max_length=100, required=False)
    confirm_existing_user = forms.BooleanField(
        required=False, label="Use the existing customer account with this email as the owner (confirm)"
    )
    approve_now = forms.BooleanField(required=False, label="Approve the company immediately (documents already checked)")

    class Meta:
        model = ServiceProvider
        fields = PROVIDER_FIELDS

    def clean_owner_email(self):
        return self.cleaned_data["owner_email"].strip().lower()

    def clean(self):
        data = super().clean()
        email = data.get("owner_email")
        if email:
            existing = User.objects.filter(email__iexact=email).first()
            if existing is None:
                if not data.get("owner_first_name", "").strip() or not data.get("owner_last_name", "").strip():
                    raise forms.ValidationError("First and last name are required to create a new owner account.")
            elif existing.is_superuser or existing.is_staff:
                self.add_error("owner_email", "Platform staff accounts cannot be company owners.")
            elif not existing.is_active:
                self.add_error("owner_email", "This account is inactive/suspended. Reactivate it first.")
            elif not data.get("confirm_existing_user"):
                self.add_error("owner_email", "An account with this email already exists. Tick the confirmation box to use it.")
        return data


class ServiceProviderChangeForm(forms.ModelForm):
    class Meta:
        model = ServiceProvider
        fields = PROVIDER_FIELDS + ("status", "status_note")
