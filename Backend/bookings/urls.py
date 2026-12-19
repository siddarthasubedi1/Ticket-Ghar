from django.urls import path

from .views import BookingDetailView, CancelBookingView, HoldSeatsView, MyBookingsView, TripSeatListView

urlpatterns = [
    path("trips/<int:trip_id>/seats/", TripSeatListView.as_view()),
    path("hold/", HoldSeatsView.as_view()),
    path("my/", MyBookingsView.as_view()),
    path("<str:code>/", BookingDetailView.as_view()),
    path("<str:code>/cancel/", CancelBookingView.as_view()),
]
