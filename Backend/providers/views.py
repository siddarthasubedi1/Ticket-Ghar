from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny

from .models import ServiceProvider
from .serializers import ServiceProviderSerializer


class MyCompaniesView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        companies = ServiceProvider.objects.filter(
            memberships__user=request.user, memberships__is_active=True
        ).distinct()

        serializer = ServiceProviderSerializer(companies, many=True)

        return Response(serializer.data)


class PublicCompanyListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        companies = ServiceProvider.objects.filter(
            status=ServiceProvider.Status.APPROVED
        )

        serializer = ServiceProviderSerializer(companies, many=True)

        return Response(serializer.data)
