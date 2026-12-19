from rest_framework.exceptions import PermissionDenied
from rest_framework_simplejwt.authentication import JWTAuthentication

# Endpoints a user with a temporary password may still call.
ALLOWED_URL_NAMES = {"change-password", "profile", "logout"}


class ActiveJWTAuthentication(JWTAuthentication):
    """JWT login that blocks users who must change their temporary password."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None
        user, _ = result
        match = getattr(request, "resolver_match", None)
        if user.must_change_password and (not match or match.url_name not in ALLOWED_URL_NAMES):
            raise PermissionDenied(
                "Change your temporary password first.", code="password_change_required"
            )
        return result
