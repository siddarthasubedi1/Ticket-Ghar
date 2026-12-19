from django.urls import path

from .views import DestinationDetailView, DestinationListView, ReviewCreateView

urlpatterns = [
    path("destinations/", DestinationListView.as_view()),
    path("destinations/<slug:slug>/", DestinationDetailView.as_view()),
    path("reviews/", ReviewCreateView.as_view()),
]
