import secrets
from decimal import Decimal
from datetime import timedelta

from django.contrib.auth.hashers import check_password, make_password
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from cart.views import get_or_create_cart
from catalog.models import Product, ProductSize
from catalog.services import calculate_item_pricing
from delivery.models import DeliveryRecord, DeliveryZone
from delivery.views import DeliveryRecordSerializer
from orders.email import (
    email_delivery_configured,
    send_order_confirmation_email,
    send_order_recovery_code_email,
)
from orders.models import Order, OrderComplaint, OrderItem, OrderRecoveryCode, OrderStatusHistory
from orders.serializers import (
    CheckoutEmailSerializer,
    OrderComplaintSerializer,
    OrderRecoveryRequestSerializer,
    OrderRecoveryVerifySerializer,
    OrderSerializer,
)


class OrderRecoveryRequestThrottle(AnonRateThrottle):
    scope = "order_recovery_request"


class OrderRecoveryVerifyThrottle(AnonRateThrottle):
    scope = "order_recovery_verify"


class CheckoutView(APIView):
    """
    Create an order atomically from the customer's server-side Cart.
    Works for both guest customers and authenticated users.
    Never trusts frontend prices.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email_serializer = CheckoutEmailSerializer(
            data={"customer_email": request.data.get("customer_email") or ""}
        )
        if not email_serializer.is_valid():
            return Response(email_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        recipient = email_serializer.validated_data.get("customer_email", "")
        response = self.create_order(request, recipient)
        if response.status_code != status.HTTP_201_CREATED:
            return response

        payload = dict(response.data)
        if not recipient:
            notification = {
                "sent": False,
                "detail": "No email address was provided at checkout.",
            }
        elif not email_delivery_configured():
            notification = {
                "sent": False,
                "detail": "Email delivery is not configured yet. Keep your order reference.",
            }
        else:
            sent = send_order_confirmation_email(
                recipient,
                payload["order_reference"],
                payload["total_amount"],
            )
            notification = {
                "sent": sent,
                "detail": (
                    "Order reference and tracking link emailed."
                    if sent
                    else "Email could not be sent. Keep your order reference."
                ),
            }
        payload["email_notification"] = notification
        return Response(payload, status=response.status_code)

    @transaction.atomic
    def create_order(self, request, customer_email):
        cart = get_or_create_cart(request)
        cart_items = list(cart.items.select_related("product", "size").prefetch_related("product__price_tiers"))
        if not cart_items:
            return Response({"detail": "Your cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        customer_name = (request.data.get("customer_name") or "").strip()
        customer_phone = (request.data.get("customer_phone") or "").strip()
        county = (request.data.get("county") or "").strip()
        town = (request.data.get("town") or "").strip()

        if not all([customer_name, customer_phone, county, town]):
            return Response(
                {"detail": "Name, phone number, county, and town are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        zone = None
        delivery_fee = Decimal("0.00")
        delivery_method = request.data.get("delivery_preference", "asili_delivery")
        zone_id = request.data.get("delivery_zone_id")
        if zone_id and delivery_method == "asili_delivery":
            zone = DeliveryZone.objects.filter(pk=zone_id, is_active=True).first()
            if zone:
                delivery_fee = Decimal(zone.charge)
        elif delivery_method == "pickup":
            delivery_fee = Decimal("0.00")

        order = Order.objects.create(
            user=request.user if request.user.is_authenticated else None,
            customer_name=customer_name,
            customer_phone=customer_phone,
            customer_email=customer_email,
            county=county,
            town=town,
            estate_area=(request.data.get("estate_area") or "").strip(),
            delivery_instructions=(request.data.get("delivery_instructions") or "").strip(),
            delivery_preference=delivery_method,
            payment_preference=(request.data.get("payment_preference") or "mpesa").strip(),
            payment_arrangement="agreed",
            delivery_fee=delivery_fee,
            source="web",
        )

        for ci in cart_items:
            pricing = calculate_item_pricing(ci.product, ci.quantity, ci.size)
            OrderItem.objects.create(
                order=order,
                product=ci.product,
                product_name=ci.product.name,
                size_label=ci.size.label if ci.size else "",
                quantity=ci.quantity,
                unit_price=pricing["unit_price"],
                line_total=pricing["line_total"],
                is_negotiated=pricing["is_negotiated"],
                tier_applied=pricing["tier_applied"] or "",
            )

        order.recalculate_totals()

        location_summary = ", ".join(filter(None, [order.estate_area, order.town, order.county]))
        DeliveryRecord.objects.create(
            order=order,
            zone=zone,
            location_summary=location_summary,
            method=delivery_method if delivery_method in ("asili_delivery", "individual_quote", "pickup") else "individual_quote",
            charge=delivery_fee,
        )

        OrderStatusHistory.objects.create(
            order=order,
            from_status="",
            to_status=order.status,
            note="Order placed via website checkout.",
            changed_by=request.user if request.user.is_authenticated else None,
        )

        cart.items.all().delete()

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class CustomerOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items", "payments", "status_history", "complaints"
        )


class CustomerOrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = "order_reference"

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related(
            "items", "payments", "status_history", "complaints"
        )


class GuestTrackOrderView(APIView):
    """
    Secure guest order tracking: requires BOTH order_reference AND matching
    customer_phone or customer_email so private details are never exposed via URL alone.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        ref = (request.data.get("order_reference") or "").strip().upper()
        verifier = (request.data.get("verification") or "").strip()
        if not ref or not verifier:
            return Response(
                {"detail": "Both order reference and phone number or email are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = (
            Order.objects.filter(order_reference__iexact=ref)
            .filter(Q(customer_phone__icontains=verifier) | Q(customer_email__iexact=verifier))
            .prefetch_related("items", "payments", "status_history")
            .first()
        )
        if not order:
            return Response(
                {"detail": "No matching order found. Please check your order reference and phone/email."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "order_reference": order.order_reference,
                "status": order.status,
                "status_display": order.get_status_display(),
                "subtotal": str(order.subtotal),
                "delivery_fee": str(order.delivery_fee),
                "total_amount": str(order.total_amount),
                "amount_paid": str(order.amount_paid),
                "outstanding_balance": str(order.outstanding_balance),
                "payment_status": order.payment_status,
                "payment_status_display": order.payment_status_display,
                "has_negotiated_items": order.has_negotiated_items,
                "payment_arrangement": order.payment_arrangement,
                "production_estimated_completion": order.production_estimated_completion,
                "delivery_status": order.delivery_record.status if hasattr(order, "delivery_record") else None,
                "delivery_expected_date": order.delivery_record.expected_date if hasattr(order, "delivery_record") else None,
                "items": [
                    {
                        "product_name": i.product_name,
                        "size_label": i.size_label,
                        "quantity": i.quantity,
                        "unit_price": str(i.unit_price) if i.unit_price is not None else None,
                        "line_total": str(i.line_total),
                        "is_negotiated": i.is_negotiated,
                    }
                    for i in order.items.all()
                ],
                "status_history": [
                    {
                        "to_status": h.to_status,
                        "note": h.note,
                        "created_at": h.created_at,
                    }
                    for h in order.status_history.all()
                ],
                "created_at": order.created_at,
            }
        )


class OrderRecoveryRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [OrderRecoveryRequestThrottle]

    def post(self, request):
        serializer = OrderRecoveryRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        if not email_delivery_configured():
            return Response(
                {"detail": "Email recovery is not available yet. Use a saved reference or contact us."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        now = timezone.now()
        recent_codes = OrderRecoveryCode.objects.filter(
            email__iexact=email,
            created_at__gte=now - timedelta(hours=1),
        )
        if recent_codes.filter(created_at__gte=now - timedelta(seconds=60)).exists():
            return Response(
                {"detail": "If an order matches that email, a recovery code will be sent."},
                status=status.HTTP_202_ACCEPTED,
            )
        if recent_codes.count() >= 5:
            return Response(
                {"detail": "If an order matches that email, a recovery code will be sent."},
                status=status.HTTP_202_ACCEPTED,
            )

        if Order.objects.filter(customer_email__iexact=email).exists():
            OrderRecoveryCode.objects.filter(
                email__iexact=email,
                consumed_at__isnull=True,
            ).update(consumed_at=now)

            code = f"{secrets.randbelow(1_000_000):06d}"
            recovery = OrderRecoveryCode.objects.create(
                email=email,
                code_hash=make_password(code),
                expires_at=now + timedelta(minutes=10),
            )
            if not send_order_recovery_code_email(email, code, 10):
                recovery.consumed_at = now
                recovery.save(update_fields=["consumed_at"])

        return Response(
            {"detail": "If an order matches that email, a recovery code will be sent."},
            status=status.HTTP_202_ACCEPTED,
        )


class OrderRecoveryVerifyView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [OrderRecoveryVerifyThrottle]

    @transaction.atomic
    def post(self, request):
        serializer = OrderRecoveryVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        code = serializer.validated_data["code"]
        now = timezone.now()

        recovery = (
            OrderRecoveryCode.objects.select_for_update()
            .filter(
                email__iexact=email,
                expires_at__gt=now,
                consumed_at__isnull=True,
                attempts__lt=5,
            )
            .first()
        )
        if not recovery:
            return Response(
                {"detail": "The recovery code is invalid or expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not check_password(code, recovery.code_hash):
            recovery.attempts += 1
            recovery.save(update_fields=["attempts"])
            return Response(
                {"detail": "The recovery code is invalid or expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        recovery.consumed_at = now
        recovery.save(update_fields=["consumed_at"])
        orders = Order.objects.filter(customer_email__iexact=email).order_by("-created_at")[:20]
        return Response(
            {
                "orders": [
                    {
                        "order_reference": order.order_reference,
                        "status_display": order.get_status_display(),
                        "created_at": order.created_at,
                    }
                    for order in orders
                ]
            }
        )


# --- Admin Order Management ---

class AdminOrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        qs = Order.objects.all().prefetch_related("items", "payments", "status_history", "complaints")
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(order_reference__icontains=search)
                | Q(customer_name__icontains=search)
                | Q(customer_phone__icontains=search)
                | Q(customer_email__icontains=search)
            )
        return qs

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        """Manual / WhatsApp order creation by the administrator."""
        data = request.data
        items_payload = data.get("items", [])
        if not items_payload:
            return Response({"detail": "At least one order item is required."}, status=status.HTTP_400_BAD_REQUEST)

        order = Order.objects.create(
            customer_name=(data.get("customer_name") or "").strip(),
            customer_phone=(data.get("customer_phone") or "").strip(),
            customer_email=(data.get("customer_email") or "").strip(),
            county=(data.get("county") or "Nakuru").strip(),
            town=(data.get("town") or "").strip(),
            estate_area=(data.get("estate_area") or "").strip(),
            delivery_instructions=(data.get("delivery_instructions") or "").strip(),
            delivery_preference=data.get("delivery_preference", "asili_delivery"),
            payment_arrangement=data.get("payment_arrangement", "agreed"),
            deposit_required=Decimal(str(data.get("deposit_required", "0") or "0")),
            delivery_fee=Decimal(str(data.get("delivery_fee", "0") or "0")),
            internal_notes=(data.get("internal_notes") or "").strip(),
            status=data.get("status", "confirmed"),
            source="manual",
        )

        for item in items_payload:
            product = Product.objects.filter(pk=item.get("product_id")).first() if item.get("product_id") else None
            size = ProductSize.objects.filter(pk=item.get("size_id")).first() if item.get("size_id") else None
            qty = max(int(item.get("quantity", 1)), 1)
            agreed_unit = item.get("unit_price")

            if agreed_unit not in (None, ""):
                unit_price = Decimal(str(agreed_unit))
                is_negotiated = False
                line_total = (unit_price * qty).quantize(Decimal("0.01"))
                tier_applied = "Agreed price"
            elif product:
                pricing = calculate_item_pricing(product, qty, size)
                unit_price = pricing["unit_price"]
                is_negotiated = pricing["is_negotiated"]
                line_total = pricing["line_total"]
                tier_applied = pricing["tier_applied"] or ""
            else:
                unit_price = None
                is_negotiated = True
                line_total = Decimal("0.00")
                tier_applied = "Negotiated"

            OrderItem.objects.create(
                order=order,
                product=product,
                product_name=item.get("product_name") or (product.name if product else "Custom Item"),
                size_label=item.get("size_label") or (size.label if size else ""),
                quantity=qty,
                unit_price=unit_price,
                line_total=line_total,
                is_negotiated=is_negotiated,
                tier_applied=tier_applied,
            )

        order.recalculate_totals()

        DeliveryRecord.objects.create(
            order=order,
            location_summary=", ".join(filter(None, [order.estate_area, order.town, order.county])),
            method="asili_delivery" if order.delivery_preference == "asili_delivery" else "individual_quote",
            charge=order.delivery_fee,
        )

        OrderStatusHistory.objects.create(
            order=order,
            from_status="",
            to_status=order.status,
            note="Manual order created by admin.",
            changed_by=request.user,
        )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="update-status")
    def update_status(self, request, pk=None):
        order = self.get_object()
        new_status = request.data.get("status")
        valid_statuses = dict(Order.STATUS_CHOICES)
        if new_status not in valid_statuses:
            return Response({"detail": "Invalid status."}, status=status.HTTP_400_BAD_REQUEST)
        old_status = order.status
        order.status = new_status
        order.save(update_fields=["status", "updated_at"])
        OrderStatusHistory.objects.create(
            order=order,
            from_status=old_status,
            to_status=new_status,
            note=(request.data.get("note") or "").strip(),
            changed_by=request.user,
        )
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["patch"], url_path="delivery")
    def update_delivery(self, request, pk=None):
        order = self.get_object()
        record, _ = DeliveryRecord.objects.get_or_create(
            order=order,
            defaults={
                "location_summary": ", ".join(filter(None, [order.estate_area, order.town, order.county])),
            },
        )
        serializer = DeliveryRecordSerializer(record, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        if updated.status == "delivered" and not updated.delivered_at:
            updated.delivered_at = timezone.now()
            updated.save(update_fields=["delivered_at"])
        if updated.charge != order.delivery_fee:
            order.delivery_fee = updated.charge
            order.recalculate_totals()
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"], url_path="complaints")
    def add_complaint(self, request, pk=None):
        order = self.get_object()
        serializer = OrderComplaintSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        complaint = serializer.save(order=order)
        return Response(OrderComplaintSerializer(complaint).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["patch"], url_path="adjust-pricing")
    @transaction.atomic
    def adjust_pricing(self, request, pk=None):
        """
        Allow the administrator to negotiate and override order item unit prices
        and/or delivery fee, then recalculate authoritative order totals.
        """
        order = self.get_object()
        items_data = request.data.get("items", [])
        changes = []

        for entry in items_data:
            item_id = entry.get("id")
            new_unit_raw = entry.get("unit_price")
            if item_id is None or new_unit_raw in (None, ""):
                continue
            item = order.items.filter(pk=item_id).first()
            if not item:
                continue
            new_unit = Decimal(str(new_unit_raw)).quantize(Decimal("0.01"))
            if new_unit < Decimal("0.00"):
                return Response({"detail": "Unit price cannot be negative."}, status=status.HTTP_400_BAD_REQUEST)
            item.unit_price = new_unit
            item.line_total = (new_unit * item.quantity).quantize(Decimal("0.01"))
            item.is_negotiated = False
            item.tier_applied = "Negotiated"
            item.save(update_fields=["unit_price", "line_total", "is_negotiated", "tier_applied"])
            changes.append(f"{item.product_name}: KSh {new_unit}")

        delivery_fee_raw = request.data.get("delivery_fee")
        if delivery_fee_raw not in (None, ""):
            new_fee = Decimal(str(delivery_fee_raw)).quantize(Decimal("0.01"))
            if new_fee < Decimal("0.00"):
                return Response({"detail": "Delivery fee cannot be negative."}, status=status.HTTP_400_BAD_REQUEST)
            order.delivery_fee = new_fee
            order.save(update_fields=["delivery_fee", "updated_at"])
            if hasattr(order, "delivery_record"):
                order.delivery_record.charge = new_fee
                order.delivery_record.save(update_fields=["charge", "updated_at"])
            changes.append(f"Delivery: KSh {new_fee}")

        order.recalculate_totals()

        if changes:
            note = (request.data.get("note") or "").strip()
            summary = "Pricing adjusted by admin — " + "; ".join(changes)
            if note:
                summary += f" ({note})"
            OrderStatusHistory.objects.create(
                order=order,
                from_status=order.status,
                to_status=order.status,
                note=summary,
                changed_by=request.user,
            )

        return Response(OrderSerializer(order).data)
