from django.urls import path

from .views import HoldSeatsView, TripSeatListView

urlpatterns = [
    path("trips/<int:trip_id>/seats/", TripSeatListView.as_view()),
    path("hold/", HoldSeatsView.as_view()),
]
