"""Role and company-scoping permissions. The backend is the source of truth for roles."""
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import SAFE_METHODS, BasePermission

TICKET_AGENT_GROUP = "Ticket Agent"


def get_role(user):
    if not (user and user.is_authenticated):
        return "ANONYMOUS"
    if user.is_superuser:
        return "ADMIN"
    if user.is_staff:
        return "AGENT"
    if user.provider_memberships.filter(is_active=True).exists():
        return "COMPANY"
    return "CUSTOMER"


class IsPlatformAdmin(BasePermission):
    """Superusers only (full platform control)."""

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and u.is_superuser)


class IsPlatformStaff(BasePermission):
    """Superusers and ticket agents (is_staff). Fine-grained access uses Django model permissions."""

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and (u.is_superuser or u.is_staff))


class HasModelPerm(BasePermission):
    """Ticket agents need the explicit Django permission named by view.required_perm."""

    def has_permission(self, request, view):
        u = request.user
        if not (u and u.is_authenticated and u.is_active):
            return False
        if u.is_superuser:
            return True
        perm = getattr(view, "required_perm", None)
        return bool(u.is_staff and perm and u.has_perm(perm))


def resolve_membership(user, company_id=None):
    """Return the user's active membership in an APPROVED company.

    company_id (if given) only *selects* among the user's own memberships; it is never trusted on its own.
    """
    from providers.models import ProviderMembership, ServiceProvider

    qs = (
        ProviderMembership.objects.filter(
            user=user, is_active=True, provider__status=ServiceProvider.Status.APPROVED
        )
        .select_related("provider")
        .order_by("id")
    )
    if company_id not in (None, ""):
        try:
            qs = qs.filter(provider_id=int(company_id))
        except (TypeError, ValueError):
            return None
    return qs.first()


class IsCompanyMember(BasePermission):
    """Active membership in an approved, non-suspended company, checked on every request.

    Sets request.membership and request.provider. Views may restrict by role with
    allowed_roles = {"OWNER", "MANAGER"}; write methods can use write_roles.
    """

    message = "You do not have an active membership in an approved company."

    def has_permission(self, request, view):
        u = request.user
        if not (u and u.is_authenticated and u.is_active):
            return False
        membership = resolve_membership(u, request.headers.get("X-Company-Id") or request.query_params.get("company"))
        if membership is None:
            return False
        allowed = getattr(view, "allowed_roles", None)
        if request.method not in SAFE_METHODS:
            allowed = getattr(view, "write_roles", allowed)
        if allowed and membership.role not in allowed:
            raise PermissionDenied("Your company role does not allow this action.", code="role_forbidden")
        request.membership = membership
        request.provider = membership.provider
        return True


# Backwards-compatible alias for older imports.
IsCompanyOwner = IsCompanyMember
