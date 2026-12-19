from django.urls import path

from .views import BusSearchView

urlpatterns = [
    path("buses/", BusSearchView.as_view(), name="bus-search"),
]
