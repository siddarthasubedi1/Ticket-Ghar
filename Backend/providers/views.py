from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ServiceProvider
from .serializers import PublicProviderSerializer, ServiceProviderSerializer


class MyCompaniesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        companies = ServiceProvider.objects.filter(
            memberships__user=request.user, memberships__is_active=True
        ).distinct()
        serializer = ServiceProviderSerializer(companies, many=True, context={"request": request})
        return Response(serializer.data)


class PublicCompanyListView(ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = PublicProviderSerializer

    def get_queryset(self):
        companies = (
            ServiceProvider.objects.filter(status=ServiceProvider.Status.APPROVED)
            .prefetch_related("amenities")
            .order_by("name")
        )
        provider_type = self.request.query_params.get("type")
        return companies.filter(provider_type=provider_type) if provider_type else companies


# ---------------------------------------------------------------- owner invitations
from django.contrib.auth.password_validation import validate_password  # noqa: E402
from django.core.exceptions import ValidationError as DjangoValidationError  # noqa: E402
from django.db import transaction  # noqa: E402
from django.utils import timezone  # noqa: E402
from rest_framework.exceptions import ValidationError  # noqa: E402

from .models import ProviderInvitation  # noqa: E402
from .onboarding import hash_token, log_event  # noqa: E402


def _invitation_or_400(raw):
    inv = (
        ProviderInvitation.objects.select_for_update()
        .select_related("provider", "user")
        .filter(token_hash=hash_token(raw or ""))
        .first()
    )
    if not inv or not inv.is_usable or not inv.user.is_active:
        raise ValidationError({"token": "This invitation is invalid, expired or already used."}, code="invalid_invitation")
    return inv


class InvitationValidateView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "invitation"

    @transaction.atomic
    def post(self, request):
        inv = _invitation_or_400(request.data.get("token"))
        return Response({"company": inv.provider.name, "email": inv.user.email, "first_name": inv.user.first_name})


class InvitationAcceptView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "invitation"

    @transaction.atomic
    def post(self, request):
        inv = _invitation_or_400(request.data.get("token"))
        password, password2 = request.data.get("password", ""), request.data.get("password2", "")
        if password != password2:
            raise ValidationError({"password": "Passwords do not match."})
        try:
            validate_password(password, user=inv.user)
        except DjangoValidationError as exc:
            raise ValidationError({"password": list(exc.messages)})
        user = inv.user
        user.set_password(password)
        user.must_change_password = False
        user.save(update_fields=["password", "must_change_password", "updated_at"])
        inv.used_at = timezone.now()
        inv.save(update_fields=["used_at"])
        log_event(inv.provider, user, "invitation_accepted", user.email)
        return Response({"message": "Account activated. You can now log in.", "company": inv.provider.name})
