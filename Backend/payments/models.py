import uuid

from django.conf import settings
from django.db import models


def payment_reference():
    return "TGP" + uuid.uuid4().hex[:20].upper()


class Payment(models.Model):
    class Gateway(models.TextChoices):
        ESEWA = "ESEWA", "eSewa"
        KHALTI = "KHALTI", "Khalti"
        CASH = "CASH", "Cash in hand"

    class Status(models.TextChoices):
        INITIATED = "INITIATED", "Initiated"
        SUCCESS = "SUCCESS", "Success"
        FAILED = "FAILED", "Failed"
        CANCELLED = "CANCELLED", "Cancelled"
        REFUNDED = "REFUNDED", "Refunded"

    # Legal transitions. Anything else is rejected by payments.services.
    TRANSITIONS = {
        "INITIATED": {"SUCCESS", "FAILED", "CANCELLED"},
        "SUCCESS": {"REFUNDED"},
        "FAILED": {
            "SUCCESS"
        },  # a late success can still arrive for a payment we gave up on
        "CANCELLED": {"SUCCESS"},
        "REFUNDED": set(),
    }

    booking = models.ForeignKey(
        "bookings.Booking", on_delete=models.PROTECT, related_name="payments"
    )
    gateway = models.CharField(max_length=10, choices=Gateway.choices)
    # Our own unique id sent to the gateway (eSewa transaction_uuid / Khalti purchase_order_id).
    reference = models.CharField(
        max_length=40, unique=True, default=payment_reference, editable=False
    )
    # Gateway-side ids: Khalti pidx; eSewa transaction_code.
    gateway_ref = models.CharField(max_length=100, blank=True, db_index=True)
    # Verified transaction id from the gateway (set only after server-side verification).
    transaction_id = models.CharField(
        max_length=100, unique=True, blank=True, null=True
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.INITIATED
    )
    payment_url = models.URLField(max_length=500, blank=True)
    failure_reason = models.CharField(max_length=255, blank=True)
    # Raw responses from the gateway's verification API (audit trail). Never contains our secret keys.
    verification_response = models.JSONField(blank=True, null=True)
    verified_at = models.DateTimeField(blank=True, null=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=["status", "created_at"])]

    def __str__(self):
        return f"{self.reference} {self.gateway} {self.status}"


class Refund(models.Model):
    class Status(models.TextChoices):
        REQUESTED = "REQUESTED", "Requested"
        APPROVED = "APPROVED", "Approved"
        COMPLETED = "COMPLETED", "Completed"
        REJECTED = "REJECTED", "Rejected"

    payment = models.ForeignKey(
        Payment, on_delete=models.PROTECT, related_name="refunds"
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    percent = models.PositiveSmallIntegerField(
        default=100, help_text="Refund percentage applied by the cancellation policy"
    )
    reason = models.TextField(blank=True)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.REQUESTED
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="refund_requests",
    )
    processed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="refunds_processed",
    )
    processed_at = models.DateTimeField(blank=True, null=True)
    # Reference of the manual/gateway refund (eSewa/Khalti dashboard refund id, bank ref, etc.).
    gateway_reference = models.CharField(max_length=100, blank=True)
    admin_note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"Refund {self.amount} ({self.status}) for {self.payment}"
