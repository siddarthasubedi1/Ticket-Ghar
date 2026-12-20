from django.urls import path

from .views import (
    BookingDetailView,
    CancelBookingView,
    HoldCapacityView,
    HoldSeatsView,
    MyBookingsView,
    TicketQRView,
    TicketView,
    TripSeatListView,
    VerifyTicketView,
)

urlpatterns = [
    path("trips/<int:trip_id>/seats/", TripSeatListView.as_view()),
    path("hold/", HoldSeatsView.as_view()),
    path("hold-capacity/", HoldCapacityView.as_view()),
    path("verify-ticket/", VerifyTicketView.as_view()),
    path("my/", MyBookingsView.as_view()),
    path("<str:code>/", BookingDetailView.as_view()),
    path("<str:code>/cancel/", CancelBookingView.as_view()),
    path("<str:code>/ticket/", TicketView.as_view()),
    path("<str:code>/ticket/qr/", TicketQRView.as_view()),
]
