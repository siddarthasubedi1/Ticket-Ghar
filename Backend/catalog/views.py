from django.contrib.contenttypes.models import ContentType
from django.db.models import Q
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from activities.models import Activity
from bookings.models import Booking
from packages.models import Package
from providers.models import ServiceProvider

from .models import Destination, Review
from .serializers import DestinationDetailSerializer, DestinationListSerializer, ReviewCreateSerializer


class DestinationListView(ListAPIView):
    """Public list. Use ?featured=true for homepage highlights."""

    permission_classes = [AllowAny]
    serializer_class = DestinationListSerializer

    def get_queryset(self):
        places = Destination.objects.filter(is_active=True).prefetch_related("gallery")
        if self.request.query_params.get("featured") == "true":
            places = places.filter(is_featured=True)
        return places


class DestinationDetailView(RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = DestinationDetailSerializer
    lookup_field = "slug"
    queryset = Destination.objects.filter(is_active=True).prefetch_related("gallery", "faqs")


# For each thing a user can review: its model and the bookings that prove they used it.
REVIEW_TARGETS = {
    "activity": (Activity, lambda i: Q(time_slot__activity_id=i)),
    "package": (Package, lambda i: Q(departure__package_id=i)),
    "provider": (ServiceProvider, lambda i: Q(trip__vehicle__provider_id=i)),
}


class ReviewCreateView(APIView):
    """Only customers with a confirmed booking can review. Reviews wait for staff approval."""

    def post(self, request):
        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        model, booking_filter = REVIEW_TARGETS[data["target"]]
        item = model.objects.filter(pk=data["id"]).first()
        if item is None:
            raise ValidationError("Not found.")
        used = Booking.objects.filter(booking_filter(item.pk), user=request.user, status=Booking.Status.CONFIRMED)
        if not used.exists():
            raise ValidationError("You can review only after a confirmed booking.")
        content_type = ContentType.objects.get_for_model(model)
        _, created = Review.objects.get_or_create(
            user=request.user, content_type=content_type, object_id=item.pk,
            defaults={"rating": data["rating"], "title": data.get("title", ""), "comment": data.get("comment", "")},
        )
        if not created:
            raise ValidationError("You have already reviewed this.")
        return Response({"message": "Thanks. Your review will appear after approval."}, status=201)
