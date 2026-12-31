from django import forms
from django.conf import settings
from django.contrib import admin, messages
from django.db import transaction
from django.urls import reverse
from django.utils import timezone
from django.utils.html import format_html

from accounts.models import User
from transport.models import Vehicle

from .forms import ServiceProviderChangeForm, ServiceProviderCreateForm
from .models import (
    Amenity,
    ChangeRequest,
    OnboardingEvent,
    ProviderDocument,
    ProviderInvitation,
    ProviderMembership,
    ServiceProvider,
)
from .onboarding import (
    create_invitation,
    log_event,
    send_existing_user_email,
    send_invitation_email,
)
from django import forms


@admin.register(Amenity)
class AmenityAdmin(admin.ModelAdmin):
    list_display = ("name", "code")
    search_fields = ("name", "code")
    fields = ("name", "code")

    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        original_clean = form.clean

        def clean(self):
            data = original_clean(self)
            if not (data.get("name") or data.get("code")):
                raise forms.ValidationError("Enter a name (for example: WiFi).")
            return data

        form.clean = clean
        return form


class ProviderDocumentInline(admin.TabularInline):
    model = ProviderDocument
    extra = 0
    fields = ("doc_type", "file", "note", "created_at", "download")
    readonly_fields = ("created_at", "download")

    def download(self, obj):
        if not obj.pk:
            return "-"
        return format_html(
            '<a href="{}" target="_blank">Open (private)</a>',
            reverse("provider-document", args=[obj.pk]),
        )


class MembershipInline(admin.TabularInline):
    model = ProviderMembership
    extra = 0
    readonly_fields = ("joined_at",)


class VehicleInline(admin.TabularInline):
    model = Vehicle
    extra = 0
    fields = ("number", "vehicle_type", "model_name", "total_seats", "status")
    show_change_link = True


class InvitationInline(admin.TabularInline):
    model = ProviderInvitation
    extra = 0
    can_delete = False
    fields = ("user", "created_at", "expires_at", "state_display")
    readonly_fields = fields

    def state_display(self, obj):
        return obj.state

    def has_add_permission(self, request, obj=None):
        return False


class EventInline(admin.TabularInline):
    model = OnboardingEvent
    extra = 0
    can_delete = False
    fields = ("created_at", "actor", "event", "detail")
    readonly_fields = fields

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(ServiceProvider)
class ServiceProviderAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "provider_type",
        "registration_number",
        "status",
        "is_verified",
        "owner",
        "created_at",
    )
    list_filter = ("provider_type", "status", "is_verified")
    search_fields = ("name", "registration_number", "email", "memberships__user__email")
    readonly_fields = (
        "created_by",
        "created_at",
        "updated_at",
        "approved_at",
        "verified_at",
        "verified_by",
    )
    filter_horizontal = ("amenities",)
    date_hierarchy = "created_at"
    actions = (
        "approve",
        "reject",
        "suspend",
        "verify",
        "resend_invitation",
        "revoke_invitations",
    )
    inlines = [
        ProviderDocumentInline,
        MembershipInline,
        VehicleInline,
        InvitationInline,
        EventInline,
    ]

    def get_inlines(self, request, obj):
        return super().get_inlines(request, obj) if obj else [ProviderDocumentInline]

    def get_form(self, request, obj=None, **kwargs):
        kwargs["form"] = ServiceProviderChangeForm if obj else ServiceProviderCreateForm
        return super().get_form(request, obj, **kwargs)

    def get_fieldsets(self, request, obj=None):
        if obj:
            return [
                (None, {"fields": ServiceProviderChangeForm.Meta.fields}),
                ("Audit", {"fields": self.readonly_fields}),
            ]
        return [
            ("Company", {"fields": ServiceProviderCreateForm.Meta.fields}),
            (
                "Owner",
                {
                    "fields": (
                        "owner_email",
                        "owner_first_name",
                        "owner_last_name",
                        "owner_phone",
                        "owner_designation",
                        "confirm_existing_user",
                    )
                },
            ),
            ("Approval", {"fields": ("approve_now",)}),
        ]

    @admin.display(description="Owner")
    def owner(self, obj):
        m = next(
            (m for m in obj.memberships.all() if m.role == "OWNER" and m.is_active),
            None,
        )
        return m.user.email if m else "-"

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("memberships__user")

    # ---- creation ------------------------------------------------------------
    def save_model(self, request, obj, form, change):
        if change:
            old = ServiceProvider.objects.get(pk=obj.pk)
            super().save_model(request, obj, form, change)
            if old.status != obj.status:
                self._status_side_effects(
                    obj, request.user, f"status changed {old.status} -> {obj.status}"
                )
            return
        d = form.cleaned_data
        email = d["owner_email"]
        invitation_raw = None
        with transaction.atomic():
            obj.created_by = request.user
            obj.status = (
                ServiceProvider.Status.APPROVED
                if d.get("approve_now")
                else ServiceProvider.Status.PENDING
            )
            if obj.status == ServiceProvider.Status.APPROVED:
                obj.approved_at = timezone.now()
            obj.save()
            owner = User.objects.filter(email__iexact=email).first()
            new_user = owner is None
            if new_user:
                owner = User(
                    email=email,
                    first_name=d["owner_first_name"].strip(),
                    last_name=d["owner_last_name"].strip(),
                    phone=d.get("owner_phone", ""),
                    terms_condition=True,
                    must_change_password=False,
                )
                owner.set_unusable_password()  # no password exists until the owner accepts the invitation
                owner.save()
            elif d.get("owner_phone") and not owner.phone:
                owner.phone = d["owner_phone"]
                owner.save(update_fields=["phone", "updated_at"])
            ProviderMembership.objects.create(
                user=owner,
                provider=obj,
                role=ProviderMembership.Role.OWNER,
                is_active=True,
                designation=d.get("owner_designation", ""),
            )
            log_event(obj, request.user, "company_created", f"status={obj.status}")
            log_event(
                obj,
                request.user,
                "owner_linked",
                f"{owner.email} ({'new' if new_user else 'existing'} account)",
            )
            if new_user:
                inv, invitation_raw = create_invitation(obj, owner, request.user)
                log_event(
                    obj,
                    request.user,
                    "invitation_created",
                    f"expires {inv.expires_at:%Y-%m-%d %H:%M}",
                )
        self._owner, self._new_user, self._raw = owner, new_user, invitation_raw
        # Email is sent after commit; a mail failure must not roll back the company, but must be shown loudly.
        try:
            if new_user:
                send_invitation_email(obj, owner, invitation_raw)
                msg = f"Company saved. Invitation email sent to {owner.email}."
            else:
                send_existing_user_email(obj, owner)
                msg = f"Company saved. Existing user {owner.email} assigned as owner and notified."
            log_event(obj, request.user, "email_sent", owner.email)
            self.message_user(request, msg, messages.SUCCESS)
        except Exception as exc:  # noqa: BLE001
            log_event(obj, request.user, "email_failed", str(exc))
            self.message_user(
                request,
                f"Company saved, but the email to {owner.email} FAILED ({exc}). Use the 'Resend invitation' action once email is fixed.",
                messages.ERROR,
            )

    def _status_side_effects(self, provider, actor, detail):
        if (
            provider.status == ServiceProvider.Status.APPROVED
            and not provider.approved_at
        ):
            provider.approved_at = timezone.now()
            provider.save(update_fields=["approved_at", "updated_at"])
        log_event(provider, actor, "status_changed", detail)

    # ---- workflow actions ------------------------------------------------------
    def _set_status(self, request, queryset, status, label):
        n = 0
        for p in queryset:
            if p.status != status:
                p.status = status
                if status == ServiceProvider.Status.APPROVED:
                    p.approved_at = timezone.now()
                p.save()
                log_event(p, request.user, label, p.status_note)
                n += 1
        self.message_user(request, f"{n} compan{'y' if n == 1 else 'ies'} {label}.")

    @admin.action(description="Approve / activate selected companies")
    def approve(self, request, queryset):
        self._set_status(request, queryset, ServiceProvider.Status.APPROVED, "approved")

    @admin.action(description="Reject selected companies")
    def reject(self, request, queryset):
        self._set_status(request, queryset, ServiceProvider.Status.REJECTED, "rejected")

    @admin.action(
        description="Suspend selected companies (blocks owner access and public listing)"
    )
    def suspend(self, request, queryset):
        self._set_status(
            request, queryset, ServiceProvider.Status.SUSPENDED, "suspended"
        )

    @admin.action(description="Mark documents as verified")
    def verify(self, request, queryset):
        for p in queryset:
            p.is_verified, p.verified_at, p.verified_by = (
                True,
                timezone.now(),
                request.user,
            )
            p.save(
                update_fields=[
                    "is_verified",
                    "verified_at",
                    "verified_by",
                    "updated_at",
                ]
            )
            log_event(p, request.user, "verified")
        self.message_user(request, "Selected companies marked verified.")

    @admin.action(description="Resend (regenerate) owner invitation")
    def resend_invitation(self, request, queryset):
        for p in queryset:
            m = (
                p.memberships.filter(role="OWNER", is_active=True)
                .select_related("user")
                .first()
            )
            if not m:
                self.message_user(request, f"{p}: no active owner.", messages.WARNING)
                continue
            if m.user.has_usable_password():
                self.message_user(
                    request,
                    f"{p}: owner already activated their account.",
                    messages.WARNING,
                )
                continue
            inv, raw = create_invitation(p, m.user, request.user)
            try:
                send_invitation_email(p, m.user, raw)
                log_event(p, request.user, "invitation_resent", m.user.email)
                self.message_user(
                    request,
                    f"{p}: invitation sent to {m.user.email}.",
                    messages.SUCCESS,
                )
            except Exception as exc:  # noqa: BLE001
                log_event(p, request.user, "email_failed", str(exc))
                self.message_user(
                    request, f"{p}: email FAILED ({exc}).", messages.ERROR
                )

    @admin.action(description="Revoke open invitations")
    def revoke_invitations(self, request, queryset):
        n = ProviderInvitation.objects.filter(
            provider__in=queryset, used_at__isnull=True, revoked_at__isnull=True
        ).update(revoked_at=timezone.now())
        for p in queryset:
            log_event(p, request.user, "invitations_revoked")
        self.message_user(request, f"{n} invitation(s) revoked.")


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
                c
                for c in self.fields["role"].choices
                if c[0] != ProviderMembership.Role.OWNER
            ]


@admin.register(ProviderMembership)
class ProviderMembershipAdmin(admin.ModelAdmin):
    form = ProviderMembershipAdminForm
    list_display = ("user", "provider", "role", "designation", "is_active")
    list_filter = ("role", "is_active")
    search_fields = ("user__email", "provider__name")
    readonly_fields = ("joined_at",)


@admin.register(ChangeRequest)
class ChangeRequestAdmin(admin.ModelAdmin):
    list_display = ("provider", "kind", "data", "status", "created_at")
    list_filter = ("status", "kind", "provider")
    readonly_fields = ("provider", "requested_by", "kind", "data", "status", "created_at")
    actions = ("approve", "reject")

    def has_add_permission(self, request):
        return False

    @admin.action(description="Approve and create")
    def approve(self, request, queryset):
        from dashboard.approvals import apply

        for r in queryset.filter(status="PENDING").order_by("created_at"):
            try:
                with transaction.atomic():
                    apply(r.kind, r.provider, r.data)
                    r.status = "APPROVED"
                    r.save(update_fields=["status"])
                self.message_user(request, f"{r}: created.")
            except Exception as exc:  # noqa: BLE001
                self.message_user(request, f"{r}: not created ({exc}).", messages.ERROR)

    @admin.action(description="Reject")
    def reject(self, request, queryset):
        queryset.filter(status="PENDING").update(status="REJECTED")


_each_context = admin.site.each_context


def _with_pending_count(request):
    context = _each_context(request)
    pending = ChangeRequest.objects.filter(status="PENDING").count() if request.user.is_staff else 0
    if pending:
        context["site_header"] = f"TicketGhar administration  🔔 {pending} pending request(s)"
    return context


admin.site.each_context = _with_pending_count
