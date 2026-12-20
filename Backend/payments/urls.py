from django.urls import path

from .views import InitiatePaymentView, PaymentStatusView, VerifyPaymentView

urlpatterns = [
    path("initiate/", InitiatePaymentView.as_view()),
    path("<str:reference>/verify/", VerifyPaymentView.as_view()),
    path("<str:reference>/", PaymentStatusView.as_view()),
]
