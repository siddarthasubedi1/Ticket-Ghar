from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .serializers import (
    UserRegisterSerializer,
    UserLoginSerializer,
    UserPasswordChangeSerializer,
)


def get_tokens_for_user(user):

    if not user.is_active:
        raise ValueError("Inactive users cannot receive tokens.")

    refresh = RefreshToken.for_user(user)

    # Add forced-password-change information to JWT.
    refresh["must_change_password"] = user.must_change_password

    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class UserRegistrationView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = UserRegisterSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        return Response(
            {
                "message": "Registration successful.",
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "must_change_password": user.must_change_password,
                },
                "tokens": get_tokens_for_user(user),
            },
            status=status.HTTP_201_CREATED,
        )


class UserLoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = UserLoginSerializer(
            data=request.data, context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        return Response(
            {
                "message": "Login successful.",
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "is_staff": user.is_staff,
                    "is_superuser": user.is_superuser,
                    "must_change_password": user.must_change_password,
                },
                "tokens": get_tokens_for_user(user),
            },
            status=status.HTTP_200_OK,
        )


class UserProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        memberships = user.provider_memberships.filter(is_active=True).select_related(
            "provider"
        )

        return Response(
            {
                "id": user.id,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "is_staff": user.is_staff,
                "is_superuser": user.is_superuser,
                "must_change_password": user.must_change_password,
                "companies": [
                    {
                        "id": membership.provider.id,
                        "name": membership.provider.name,
                        "provider_type": membership.provider.provider_type,
                        "role": membership.role,
                        "status": membership.provider.status,
                    }
                    for membership in memberships
                ],
            }
        )


class UserPasswordChangeView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = UserPasswordChangeSerializer(
            data=request.data, context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        user = request.user

        user.set_password(serializer.validated_data["password"])

        user.must_change_password = False

        user.save(
            update_fields=[
                "password",
                "must_change_password",
                "updated_at",
            ]
        )

        return Response(
            {"message": "Password changed successfully. Please log in again."},
            status=status.HTTP_200_OK,
        )


class AuthTokenRefreshView(TokenRefreshView):
    throttle_scope = "auth"


class UserLogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh", "")).blacklist()
        except TokenError:
            return Response({"detail": "Invalid refresh token."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"message": "Logged out."})
