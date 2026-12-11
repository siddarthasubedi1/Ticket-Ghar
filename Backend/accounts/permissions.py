from rest_framework.permissions import BasePermission


class IsPlatformAdmin(BasePermission):
    """
    Only Django superusers can access platform administration.
    """

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_active
            and request.user.is_superuser
        )


class IsCompanyOwner(BasePermission):
    """
    User must be an active OWNER of the requested company.
    """

    def has_permission(self, request, view):

        return bool(
            request.user and request.user.is_authenticated and request.user.is_active
        )

    def has_object_permission(self, request, view, obj):

        return obj.memberships.filter(
            user=request.user, role="OWNER", is_active=True
        ).exists()


class IsCompanyMember(BasePermission):
    """
    User must belong to the company.
    """

    def has_object_permission(self, request, view, obj):

        return obj.memberships.filter(user=request.user, is_active=True).exists()
