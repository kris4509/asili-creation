import secrets
from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import Sum
from django.utils import timezone

from catalog.models import Product


def generate_order_reference() -> str:
    year = timezone.now().year
    token = secrets.token_hex(3).upper()
    return f"AC-{year}-{token}"


class Order(models.Model):
    STATUS_CHOICES = [
        ("pending_confirmation", "Pending Confirmation"),
        ("confirmed", "Confirmed"),
        ("in_production", "In Production"),
        ("ready_for_delivery", "Ready for Delivery"),
        ("out_for_delivery", "Out for Delivery"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]
    PAYMENT_ARRANGEMENT_CHOICES = [
        ("full", "Full Payment Before Production"),
        ("deposit", "Deposit + Balance"),
        ("agreed", "Individually Agreed Arrangement"),
    ]
    SOURCE_CHOICES = [
        ("web", "Website Checkout"),
        ("manual", "Manual / WhatsApp Order"),
    ]

    order_reference = models.CharField(max_length=32, unique=True, db_index=True, default=generate_order_reference)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="orders",
    )
    customer_name = models.CharField(max_length=150)
    customer_phone = models.CharField(max_length=32, db_index=True)
    customer_email = models.EmailField(blank=True, default="")

    county = models.CharField(max_length=100)
    town = models.CharField(max_length=100)
    estate_area = models.CharField(max_length=150, blank=True, default="")
    delivery_instructions = models.TextField(blank=True, default="")
    delivery_preference = models.CharField(max_length=60, default="asili_delivery")

    payment_arrangement = models.CharField(max_length=20, choices=PAYMENT_ARRANGEMENT_CHOICES, default="full")
    payment_preference = models.CharField(max_length=40, default="mpesa")
    deposit_required = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    delivery_fee = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    has_negotiated_items = models.BooleanField(default=False)

    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default="pending_confirmation", db_index=True)
    source = models.CharField(max_length=16, choices=SOURCE_CHOICES, default="web")

    production_estimated_completion = models.DateField(null=True, blank=True)
    quality_checked = models.BooleanField(default=False)
    quality_notes = models.TextField(blank=True, default="")
    internal_notes = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def amount_paid(self) -> Decimal:
        total = self.payments.filter(status="confirmed").aggregate(s=Sum("amount"))["s"]
        return Decimal(total or "0.00").quantize(Decimal("0.01"))

    @property
    def outstanding_balance(self) -> Decimal:
        bal = Decimal(self.total_amount) - self.amount_paid
        return max(bal, Decimal("0.00")).quantize(Decimal("0.01"))

    @property
    def payment_status(self) -> str:
        paid = self.amount_paid
        total = Decimal(self.total_amount)
        if total > 0 and paid >= total:
            return "paid"
        if paid > 0:
            return "partially_paid"
        return "unpaid"

    @property
    def payment_status_display(self) -> str:
        return {
            "paid": "Paid",
            "partially_paid": "Partially Paid",
            "unpaid": "Unpaid",
        }.get(self.payment_status, "Unpaid")

    def recalculate_totals(self):
        sub = self.items.aggregate(s=Sum("line_total"))["s"] or Decimal("0.00")
        self.subtotal = Decimal(sub).quantize(Decimal("0.01"))
        self.total_amount = (self.subtotal + Decimal(self.delivery_fee)).quantize(Decimal("0.01"))
        self.has_negotiated_items = self.items.filter(is_negotiated=True).exists()
        self.save(update_fields=["subtotal", "total_amount", "has_negotiated_items", "updated_at"])

    def __str__(self):
        return f"{self.order_reference} — {self.customer_name}"


class OrderRecoveryCode(models.Model):
    email = models.EmailField(db_index=True)
    code_hash = models.CharField(max_length=128)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["email", "created_at"])]


class OrderItem(models.Model):
    """Immutable snapshot of ordered item & agreed pricing."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    product_name = models.CharField(max_length=200)
    size_label = models.CharField(max_length=50, blank=True, default="")
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    line_total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    is_negotiated = models.BooleanField(default=False)
    tier_applied = models.CharField(max_length=60, blank=True, default="")

    def __str__(self):
        return f"{self.product_name} ({self.size_label}) x {self.quantity}"


class OrderStatusHistory(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="status_history")
    from_status = models.CharField(max_length=32, blank=True, default="")
    to_status = models.CharField(max_length=32)
    note = models.TextField(blank=True, default="")
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class OrderComplaint(models.Model):
    REFUND_STATUS_CHOICES = [
        ("none", "No Refund"),
        ("pending", "Pending Review"),
        ("approved", "Approved"),
        ("refunded", "Refunded"),
        ("declined", "Declined"),
    ]

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="complaints")
    reason = models.CharField(max_length=150)
    details = models.TextField(blank=True, default="")
    resolution = models.TextField(blank=True, default="")
    refund_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    refund_status = models.CharField(max_length=20, choices=REFUND_STATUS_CHOICES, default="none")
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
