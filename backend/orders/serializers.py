from decimal import Decimal
from rest_framework import serializers

from delivery.views import DeliveryRecordSerializer
from orders.models import Order, OrderComplaint, OrderItem, OrderStatusHistory
from payments.models import Payment


class PaymentSerializer(serializers.ModelSerializer):
    order_reference = serializers.CharField(source="order.order_reference", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "order",
            "order_reference",
            "amount",
            "method",
            "status",
            "transaction_reference",
            "checkout_request_id",
            "phone_number",
            "notes",
            "paid_at",
            "created_at",
        ]
        read_only_fields = ["id", "order_reference", "checkout_request_id", "created_at"]


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "size_label",
            "quantity",
            "unit_price",
            "line_total",
            "is_negotiated",
            "tier_applied",
        ]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = OrderStatusHistory
        fields = ["id", "from_status", "to_status", "note", "changed_by_name", "created_at"]

    def get_changed_by_name(self, obj):
        if not obj.changed_by:
            return "System"
        return obj.changed_by.get_full_name() or obj.changed_by.username


class OrderComplaintSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderComplaint
        fields = [
            "id",
            "order",
            "reason",
            "details",
            "resolution",
            "refund_amount",
            "refund_status",
            "resolved_at",
            "created_at",
        ]
        read_only_fields = ["id", "order", "created_at"]


class CheckoutEmailSerializer(serializers.Serializer):
    customer_email = serializers.EmailField(required=False, allow_blank=True)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)
    delivery_record = DeliveryRecordSerializer(read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    complaints = OrderComplaintSerializer(many=True, read_only=True)
    amount_paid = serializers.SerializerMethodField()
    outstanding_balance = serializers.SerializerMethodField()
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    payment_status = serializers.CharField(read_only=True)
    payment_status_display = serializers.CharField(read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_reference",
            "user",
            "customer_name",
            "customer_phone",
            "customer_email",
            "county",
            "town",
            "estate_area",
            "delivery_instructions",
            "delivery_preference",
            "payment_arrangement",
            "payment_preference",
            "deposit_required",
            "subtotal",
            "delivery_fee",
            "total_amount",
            "amount_paid",
            "outstanding_balance",
            "payment_status",
            "payment_status_display",
            "has_negotiated_items",
            "status",
            "status_display",
            "source",
            "production_estimated_completion",
            "quality_checked",
            "quality_notes",
            "internal_notes",
            "items",
            "payments",
            "delivery_record",
            "status_history",
            "complaints",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "order_reference", "subtotal", "total_amount", "created_at", "updated_at"]

    def get_amount_paid(self, obj):
        return str(obj.amount_paid)

    def get_outstanding_balance(self, obj):
        return str(obj.outstanding_balance)


class OrderRecoveryRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()


class OrderRecoveryVerifySerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.RegexField(r"^\d{6}$")

    def validate_email(self, value):
        return value.strip().lower()
