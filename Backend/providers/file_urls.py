from django.urls import path

from .file_views import provider_document

urlpatterns = [path("provider-documents/<int:pk>/", provider_document, name="provider-document")]
