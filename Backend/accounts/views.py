import hashlib
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .models import PasswordResetToken, User
from .permissions import get_role
from .serializers import (
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    ProfileUpdateSerializer,
    UserLoginSerializer,
    UserPasswordChangeSerializer,
    UserRegisterSerializer,
)

audit = logging.getLogger("audit")


def get_tokens_for_user(user):
    if not user.is_active:
        raise ValueError("Inactive users cannot receive tokens.")
    refresh = RefreshToken.for_user(user)
    refresh["must_change_password"] = user.must_change_password
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def user_payload(user):
    memberships = user.provider_memberships.filter(is_active=True).select_related(
        "provider"
    )
    return {
        "id": user.id,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "phone": user.phone,
        "gender": user.gender,
        "role": get_role(user),
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
        "must_change_password": user.must_change_password,
        "companies": [
            {
                "id": m.provider.id,
                "name": m.provider.name,
                "provider_type": m.provider.provider_type,
                "role": m.role,
                "status": m.provider.status,
                "logo": m.provider.logo.url if m.provider.logo else None,
            }
            for m in memberships
        ],
    }


class UserRegistrationView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "register"

    def post(self, request):
        serializer = UserRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "message": "Registration successful.",
                "user": user_payload(user),
                "tokens": get_tokens_for_user(user),
            },
            status=status.HTTP_201_CREATED,
        )


class UserLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "login"

    def post(self, request):
        serializer = UserLoginSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        audit.info("login user=%s role=%s", user.pk, get_role(user))
        return Response(
            {
                "message": "Login successful.",
                "user": user_payload(user),
                "tokens": get_tokens_for_user(user),
            }
        )


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(user_payload(request.user))

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(user_payload(request.user))


class UserPasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "password_change"

    def post(self, request):
        serializer = UserPasswordChangeSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["password"])
        user.must_change_password = False
        user.save(update_fields=["password", "must_change_password", "updated_at"])
        audit.info("password_changed user=%s", user.pk)
        # Older tokens are revoked (CHECK_REVOKE_TOKEN), so the client must log in again.
        return Response(
            {
                "message": "Password changed successfully. Please log in again.",
                "relogin_required": True,
            }
        )


class AuthTokenRefreshView(TokenRefreshView):
    throttle_scope = "auth"


class UserLogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh", "")).blacklist()
        except TokenError:
            return Response(
                {"detail": "Invalid refresh token.", "code": "invalid_token"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"message": "Logged out."})


def _hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


class PasswordResetRequestView(APIView):
    """Always answers 200 so it cannot be used to discover which emails are registered."""

    permission_classes = [AllowAny]
    throttle_scope = "password_reset"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            raw = secrets.token_urlsafe(32)
            PasswordResetToken.objects.filter(user=user, used_at__isnull=True).update(
                used_at=timezone.now()
            )
            PasswordResetToken.objects.create(
                user=user,
                token_hash=_hash(raw),
                expires_at=timezone.now()
                + timedelta(minutes=settings.PASSWORD_RESET_TTL_MINUTES),
            )
            link = f"{settings.FRONTEND_BASE_URL}/reset-password?token={raw}"
            try:
                send_mail(
                    "Reset your TicketGhar password",
                    f"Hello {user.first_name},\n\nUse this link to set a new password "
                    f"(valid for {settings.PASSWORD_RESET_TTL_MINUTES} minutes, single use):\n{link}\n\n"
                    "If you did not request this, you can ignore this email.",
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                )
            except Exception:  # never reveal delivery problems to the caller
                audit.exception("password_reset_email_failed user=%s", user.pk)
        return Response(
            {"message": "If that email is registered, a reset link has been sent."}
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "password_reset"

    @transaction.atomic
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        record = (
            PasswordResetToken.objects.select_for_update()
            .select_related("user")
            .filter(token_hash=_hash(serializer.validated_data["token"]))
            .first()
        )
        if (
            not record
            or record.used_at
            or record.expires_at < timezone.now()
            or not record.user.is_active
        ):
            raise ValidationError(
                {"token": "This reset link is invalid or has expired."},
                code="invalid_token",
            )
        try:
            validate_password(serializer.validated_data["password"], user=record.user)
        except DjangoValidationError as exc:
            raise ValidationError({"password": list(exc.messages)})
        user = record.user
        user.set_password(serializer.validated_data["password"])
        user.must_change_password = False
        user.save(update_fields=["password", "must_change_password", "updated_at"])
        record.used_at = timezone.now()
        record.save(update_fields=["used_at"])
        audit.info("password_reset user=%s", user.pk)
        return Response({"message": "Password updated. You can now log in."})
