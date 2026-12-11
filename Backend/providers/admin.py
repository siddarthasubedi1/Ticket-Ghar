from django import forms
from django.conf import settings
from django.contrib import admin, messages
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.utils.crypto import get_random_string

from accounts.models import User
from .forms import ServiceProviderCreateForm, ServiceProviderChangeForm
from .models import Amenity, ProviderMembership, ServiceProvider


@admin.register(Amenity)
class AmenityAdmin(admin.ModelAdmin):
    list_display = ("code",)
    search_fields = ("code",)


@admin.register(ServiceProvider)
class ServiceProviderAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "provider_type",
        "registration_number",
        "status",
        "created_at",
    )
    list_filter = ("provider_type", "status")
    search_fields = ("name", "registration_number", "email")
    readonly_fields = ("created_by", "created_at", "updated_at")

    # Enables selecting multiple amenities in the admin.
    filter_horizontal = ("amenities",)

    def get_form(self, request, obj=None, **kwargs):
        kwargs["form"] = ServiceProviderChangeForm if obj else ServiceProviderCreateForm
        return super().get_form(request, obj, **kwargs)

    @transaction.atomic
    def save_model(self, request, obj, form, change):
        if change:
            super().save_model(request, obj, form, change)
            return

        obj.created_by = request.user
        obj.save()

        owner_email = form.cleaned_data["owner_email"]
        owner = User.objects.filter(email__iexact=owner_email).first()
        temporary_password = None

        if owner is None:
            temporary_password = get_random_string(16)
            owner = User.objects.create_user(
                email=owner_email,
                first_name=form.cleaned_data["owner_first_name"].strip(),
                last_name=form.cleaned_data["owner_last_name"].strip(),
                password=temporary_password,
                terms_condition=True,
            )
            owner.must_change_password = True
            owner.save(update_fields=["must_change_password", "updated_at"])
        elif not owner.is_active:
            raise ValidationError(
                "This email belongs to an inactive user. "
                "Activate the account before assigning it as an owner."
            )

        ProviderMembership.objects.create(
            user=owner,
            provider=obj,
            role=ProviderMembership.Role.OWNER,
            is_active=True,
        )

        login_url = getattr(
            settings,
            "COMPANY_LOGIN_URL",
            "http://127.0.0.1:5173/login/",
        )

        if temporary_password:
            subject = f"Your {obj.name} company account for TicketGhar"
            message = (
                f"Hello {owner.first_name},\n\n"
                f"A company owner account has been created for {obj.name} "
                "on TicketGhar.\n\n"
                f"Login email: {owner.email}\n"
                f"Temporary password: {temporary_password}\n"
                f"Login page: {login_url}\n\n"
                "For security, you must change this temporary password "
                "after your first login.\n"
                "Please do not share these credentials."
            )
        else:
            subject = f"You have been added to {obj.name} on TicketGhar"
            message = (
                f"Hello {owner.first_name},\n\n"
                f"Your existing TicketGhar account ({owner.email}) has been "
                f"assigned as the owner of {obj.name}.\n"
                f"Login page: {login_url}\n\n"
                "Use your existing password to sign in."
            )

        sent_count = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[owner.email],
            fail_silently=False,
        )

        if sent_count != 1:
            raise ValidationError(
                "The owner account was not emailed. Check your email backend "
                "settings and try again."
            )

        if temporary_password:
            messages.success(
                request,
                "Company saved. Owner account created and login email "
                f"sent to {owner.email}.",
            )
        else:
            messages.success(
                request,
                "Company saved. Existing TicketGhar user "
                f"{owner.email} was assigned as owner and notified by email.",
            )


class ProviderMembershipAdminForm(forms.ModelForm):
    class Meta:
        model = ProviderMembership
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        if (
            self.instance
            and self.instance.pk
            and self.instance.role == ProviderMembership.Role.OWNER
        ):
            self.fields["role"].disabled = True
        else:
            self.fields["role"].choices = [
                choice
                for choice in self.fields["role"].choices
                if choice[0] != ProviderMembership.Role.OWNER
            ]


@admin.register(ProviderMembership)
class ProviderMembershipAdmin(admin.ModelAdmin):
    form = ProviderMembershipAdminForm
    list_display = ("user", "provider", "role", "is_active")
    list_filter = ("role", "is_active")
    search_fields = ("user__email", "provider__name")
    readonly_fields = ("joined_at",)
