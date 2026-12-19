from django.urls import path

from .views import BusSearchView, FlightSearchView, TripDetailView

urlpatterns = [
    path("buses/", BusSearchView.as_view(), name="bus-search"),
    path("flights/", FlightSearchView.as_view(), name="flight-search"),
    path("trips/<int:pk>/", TripDetailView.as_view(), name="trip-detail"),
]
