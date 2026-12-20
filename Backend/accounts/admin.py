from django import forms
from django.contrib import admin
from django.contrib.auth.forms import ReadOnlyPasswordHashField
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import User


class UserCreationForm(forms.ModelForm):

    password1 = forms.CharField(widget=forms.PasswordInput)
    password2 = forms.CharField(widget=forms.PasswordInput)

    class Meta:
        model = User
        fields = (
            "email",
            "first_name",
            "last_name",
            "gender",
            "terms_condition",
        )

    def clean_password2(self):

        password1 = self.cleaned_data.get("password1")
        password2 = self.cleaned_data.get("password2")

        if password1 and password2 and password1 != password2:
            raise forms.ValidationError("Passwords do not match.")

        return password2

    def save(self, commit=True):

        user = super().save(commit=False)

        user.set_password(self.cleaned_data["password1"])

        if commit:
            user.save()

        return user


class UserChangeForm(forms.ModelForm):

    password = ReadOnlyPasswordHashField()

    class Meta:
        model = User
        fields = "__all__"


@admin.register(User)
class UserAdmin(BaseUserAdmin):

    form = UserChangeForm
    add_form = UserCreationForm

    ordering = ("email",)

    list_display = (
        "email",
        "first_name",
        "last_name",
        "status",
        "is_staff",
        "is_superuser",
        "must_change_password",
    )

    list_filter = (
        "status",
        "is_active",
        "is_staff",
        "is_superuser",
    )

    search_fields = ("email", "first_name", "last_name")

    fieldsets = (
        ("Account", {"fields": ("email", "password")}),
        (
            "Personal information",
            {
                "fields": (
                    "first_name",
                    "last_name",
                    "gender",
                    "terms_condition",
                )
            },
        ),
        (
            "Permissions",
            {
                "fields": (
                    "status",
                    "status_reason",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Company onboarding", {"fields": ("must_change_password",)}),
    )

    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "first_name",
                    "last_name",
                    "gender",
                    "terms_condition",
                    "password1",
                    "password2",
                ),
            },
        ),
    )

    filter_horizontal = ("groups", "user_permissions")
    readonly_fields = ()
    actions = ("activate_users", "suspend_users", "deactivate_users", "make_ticket_agent")

    @admin.action(description="Activate selected accounts")
    def activate_users(self, request, queryset):
        for u in queryset:
            u.status, u.status_reason, u.is_active = User.Status.ACTIVE, "", True
            u.save()

    @admin.action(description="Suspend selected accounts")
    def suspend_users(self, request, queryset):
        for u in queryset.exclude(pk=request.user.pk):
            u.status = User.Status.SUSPENDED
            u.save()

    @admin.action(description="Deactivate selected accounts")
    def deactivate_users(self, request, queryset):
        for u in queryset.exclude(pk=request.user.pk):
            u.status = User.Status.DEACTIVATED
            u.save()

    @admin.action(description="Make selected users Ticket Agents (staff, limited permissions)")
    def make_ticket_agent(self, request, queryset):
        from django.contrib.auth.models import Group

        group, _ = Group.objects.get_or_create(name="Ticket Agent")
        for u in queryset.filter(is_superuser=False):
            u.is_staff = True
            u.save(update_fields=["is_staff", "updated_at"])
            u.groups.add(group)


from .models import PasswordResetToken  # noqa: E402


@admin.register(PasswordResetToken)
class PasswordResetTokenAdmin(admin.ModelAdmin):
    list_display = ("user", "created_at", "expires_at", "used_at")
    readonly_fields = ("user", "token_hash", "expires_at", "used_at", "created_at")

    def has_add_permission(self, request):
        return False
