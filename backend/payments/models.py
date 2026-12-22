from django.conf import settings
from django.db import models

from orders.models import Order


class Payment(models.Model):
    METHOD_CHOICES = [
        ("mpesa", "M-Pesa"),
        ("cash", "Cash"),
        ("bank", "Bank Transfer"),
        ("other", "Other"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
    ]

    order = models.ForeignKey(Order, on_delete=models.PROTECT, related_name="payments")
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    method = models.CharField(max_length=20, choices=METHOD_CHOICES, default="mpesa")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending", db_index=True)
    transaction_reference = models.CharField(max_length=100, unique=True, null=True, blank=True)
    checkout_request_id = models.CharField(max_length=120, unique=True, null=True, blank=True, db_index=True)
    phone_number = models.CharField(max_length=32, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    raw_callback_payload = models.JSONField(null=True, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order.order_reference} — KSh {self.amount} ({self.status})"
