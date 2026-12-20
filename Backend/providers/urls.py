from django.urls import path

from .views import InvitationAcceptView, InvitationValidateView, MyCompaniesView, PublicCompanyListView

urlpatterns = [
    path("my-companies/", MyCompaniesView.as_view(), name="my-companies"),
    path("public/", PublicCompanyListView.as_view(), name="public-companies"),
    path("invitations/validate/", InvitationValidateView.as_view(), name="invitation-validate"),
    path("invitations/accept/", InvitationAcceptView.as_view(), name="invitation-accept"),
]
