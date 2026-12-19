from django import forms
from django.contrib.auth import get_user_model

from .models import ServiceProvider

User = get_user_model()


class ServiceProviderCreateForm(forms.ModelForm):
    """Admin-only form that collects company details and its first owner."""

    owner_email = forms.EmailField(label="Company owner email")
    owner_first_name = forms.CharField(max_length=150, required=False)
    owner_last_name = forms.CharField(max_length=150, required=False)

    class Meta:
        model = ServiceProvider
        fields = (
            "name",
            "provider_type",
            "registration_number",
            "email",
            "phone",
            "address",
            "description",
            "tagline",
            "website",
            "cover_image",
            "logo",
            "amenities",
            "other_amenity_details",
            "status",
        )

    def clean_owner_email(self):
        return self.cleaned_data["owner_email"].strip().lower()

    def clean(self):
        cleaned_data = super().clean()
        owner_email = cleaned_data.get("owner_email")
        first_name = cleaned_data.get("owner_first_name", "").strip()
        last_name = cleaned_data.get("owner_last_name", "").strip()

        if owner_email:
            existing_user = User.objects.filter(email__iexact=owner_email).first()

            if existing_user and existing_user.is_superuser:
                self.add_error(
                    "owner_email",
                    "A platform superuser cannot be assigned as a company owner.",
                )
            elif existing_user and not existing_user.is_active:
                self.add_error(
                    "owner_email",
                    "This email belongs to an inactive user. Activate the account first.",
                )
            elif not existing_user and (not first_name or not last_name):
                raise forms.ValidationError(
                    "First and last name are required when creating "
                    "a new owner account."
                )

        return cleaned_data


class ServiceProviderChangeForm(forms.ModelForm):
    class Meta:
        model = ServiceProvider
        fields = (
            "name",
            "provider_type",
            "registration_number",
            "email",
            "phone",
            "address",
            "description",
            "tagline",
            "website",
            "cover_image",
            "logo",
            "amenities",
            "other_amenity_details",
            "status",
        )
