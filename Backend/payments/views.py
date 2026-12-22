from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.models import Booking

from . import gateways
from .models import Payment
from .services import PaymentRejected, initiate_payment, verify_payment


class InitiateSerializer(serializers.Serializer):
    booking_code = serializers.CharField()
    gateway = serializers.ChoiceField(choices=Payment.Gateway.choices)


class InitiatePaymentView(APIView):
    throttle_scope = "payment"

    def post(self, request):
        s = InitiateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        booking = get_object_or_404(
            Booking, code=s.validated_data["booking_code"], user=request.user
        )
        try:
            payment, redirect = initiate_payment(booking, s.validated_data["gateway"])
        except PaymentRejected as exc:
            raise ValidationError(str(exc))
        except gateways.GatewayError as exc:
            raise ValidationError({"detail": str(exc), "code": "gateway_error"})
        return Response(
            {
                "reference": payment.reference,
                "gateway": payment.gateway,
                "redirect": redirect,
            },
            status=201,
        )


class VerifyPaymentView(APIView):
    """The frontend result page calls this after the gateway redirects back.

    Only the payment *reference* is trusted for lookup; success is decided by the gateway's API, never by the
    query-string status or by anything else the browser sends.
    """

    throttle_scope = "payment"

    def post(self, request, reference):
        payment = get_object_or_404(
            Payment.objects.select_related("booking"),
            reference=reference,
            booking__user=request.user,
        )
        if payment.gateway == Payment.Gateway.CASH:
            raise ValidationError("Cash payments are confirmed by the admin.")
        try:
            payment, outcome = verify_payment(
                payment.pk, esewa_data=request.data.get("data") or None
            )
        except gateways.GatewayError as exc:
            # We could not reach/understand the gateway: state is unchanged, caller can retry.
            return Response(
                {"outcome": "unverified", "detail": str(exc), "status": payment.status},
                status=202,
            )
        except PaymentRejected as exc:
            raise ValidationError(str(exc))
        payment.booking.refresh_from_db()
        return Response(
            {
                "outcome": outcome,
                "payment_status": payment.status,
                "booking_code": payment.booking.code,
                "booking_status": payment.booking.status,
            }
        )


class PaymentStatusView(APIView):
    def get(self, request, reference):
        payment = get_object_or_404(
            Payment.objects.select_related("booking"),
            reference=reference,
            booking__user=request.user,
        )
        return Response(
            {
                "payment_status": payment.status,
                "booking_code": payment.booking.code,
                "booking_status": payment.booking.status,
            }
        )
