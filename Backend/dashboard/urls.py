from django.urls import path

from . import views as v

urlpatterns = [
    path("activities/<int:pk>/photos/", v.ActivityPhotos.as_view()),
    path("packages/<int:pk>/photos/", v.PackagePhotos.as_view()),
    path("requests/", v.RequestView.as_view()),
    path("me/", v.CompanyMeView.as_view()),
    path("overview/", v.OverviewView.as_view()),
    path("vehicles/", v.VehicleListCreate.as_view()),
    path("vehicles/<int:pk>/", v.VehicleDetail.as_view()),
    path("vehicles/<int:pk>/photos/", v.VehiclePhotos.as_view()),
    path("routes/", v.RouteListCreate.as_view()),
    path("trips/", v.TripListCreate.as_view()),
    path("trips/<int:pk>/", v.TripDetail.as_view()),
    path("trips/<int:pk>/seats/", v.TripSeatMap.as_view()),
    path("activities/", v.ActivityList.as_view()),
    path("packages/", v.PackageList.as_view()),
    path("capacity/", v.CapacityView.as_view()),
    path("bookings/", v.BookingList.as_view()),
    path("bookings/<str:code>/", v.BookingDetail.as_view()),
    path("customers/", v.CustomerList.as_view()),
    path("revenue/", v.RevenueView.as_view()),
    path("reviews/", v.ReviewList.as_view()),
    path("profile/", v.CompanyProfile.as_view()),
]
