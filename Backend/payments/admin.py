from django.contrib import admin, messages
from django.db import transaction
from django.utils import timezone

from .models import Payment, Refund


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = (
        "reference",
        "booking",
        "gateway",
        "amount",
        "status",
        "paid_at",
        "created_at",
    )
    list_filter = ("gateway", "status")
    search_fields = (
        "reference",
        "gateway_ref",
        "transaction_id",
        "booking__code",
        "booking__user__email",
    )
    readonly_fields = [f.name for f in Payment._meta.fields]
    date_hierarchy = "created_at"
    actions = ("cash_received",)

    @admin.action(description="Mark cash received")
    def cash_received(self, request, queryset):
        n = queryset.filter(
            gateway="CASH", status="INITIATED", booking__status="CONFIRMED"
        ).update(status="SUCCESS", paid_at=timezone.now(), verified_at=timezone.now())
        self.message_user(request, f"{n} cash payment(s) marked as received.")

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Refund)
class RefundAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "payment",
        "amount",
        "percent",
        "status",
        "requested_by",
        "processed_by",
        "created_at",
    )
    list_filter = ("status",)
    search_fields = (
        "payment__reference",
        "payment__booking__code",
        "gateway_reference",
    )
    readonly_fields = (
        "payment",
        "amount",
        "percent",
        "reason",
        "requested_by",
        "processed_by",
        "processed_at",
        "created_at",
    )
    actions = ("approve", "reject", "mark_completed")

    def _move(self, request, queryset, allowed_from, to, label):
        done = 0
        with transaction.atomic():
            for r in queryset.select_for_update():
                if r.status in allowed_from:
                    r.status = to
                    r.processed_by = request.user
                    r.processed_at = timezone.now()
                    r.save()
                    if to == Refund.Status.COMPLETED:
                        p = r.payment
                        if r.amount >= p.amount:
                            p.status = Payment.Status.REFUNDED
                            p.save(update_fields=["status", "updated_at"])
                    done += 1
        self.message_user(
            request,
            f"{done} refund(s) {label}.",
            messages.SUCCESS if done else messages.WARNING,
        )

    @admin.action(description="Approve selected refund requests")
    def approve(self, request, queryset):
        self._move(
            request,
            queryset,
            {Refund.Status.REQUESTED},
            Refund.Status.APPROVED,
            "approved",
        )

    @admin.action(description="Reject selected refund requests")
    def reject(self, request, queryset):
        self._move(
            request,
            queryset,
            {Refund.Status.REQUESTED, Refund.Status.APPROVED},
            Refund.Status.REJECTED,
            "rejected",
        )

    @admin.action(
        description="Mark as completed (money was sent back through the gateway dashboard/bank)"
    )
    def mark_completed(self, request, queryset):
        self._move(
            request,
            queryset,
            {Refund.Status.APPROVED},
            Refund.Status.COMPLETED,
            "completed",
        )
