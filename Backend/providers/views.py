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
