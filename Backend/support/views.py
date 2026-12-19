from rest_framework.generics import CreateAPIView
from rest_framework.permissions import AllowAny

from .serializers import ContactMessageSerializer


class ContactMessageCreateView(CreateAPIView):
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "contact"
