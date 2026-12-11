from django.urls import path

from .views import (
    MyCompaniesView,
    PublicCompanyListView,
)

urlpatterns = [
    path("my-companies/", MyCompaniesView.as_view(), name="my-companies"),
    path("public/", PublicCompanyListView.as_view(), name="public-companies"),
]
