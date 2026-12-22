from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order, OrderStatusHistory
from orders.serializers import PaymentSerializer
from payments.models import Payment
from payments.mpesa import MPesaNotConfiguredError, initiate_stk_push


class MPesaSTKPushView(APIView):
    """Initiate an M-Pesa Daraja STK Push for an order (when MPESA_ENABLED=True)."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        order_ref = (request.data.get("order_reference") or "").strip()
        phone = (request.data.get("phone_number") or "").strip()
        order = get_object_or_404(Order, order_reference__iexact=order_ref)

        amount_raw = request.data.get("amount") or order.outstanding_balance
        try:
            amount = Decimal(str(amount_raw))
        except Exception:
            return Response({"detail": "Invalid payment amount."}, status=status.HTTP_400_BAD_REQUEST)

        if amount <= 0:
            return Response({"detail": "Amount must be greater than zero."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            daraja_resp = initiate_stk_push(order, phone or order.customer_phone, amount)
        except MPesaNotConfiguredError as exc:
            return Response({"detail": str(exc), "mpesa_enabled": False}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as exc:
            return Response({"detail": f"Could not initiate STK Push: {exc}"}, status=status.HTTP_502_BAD_GATEWAY)

        checkout_id = daraja_resp.get("CheckoutRequestID")
        payment = Payment.objects.create(
            order=order,
            amount=amount,
            method="mpesa",
            status="pending",
            checkout_request_id=checkout_id,
            phone_number=phone or order.customer_phone,
            notes="STK Push initiated; awaiting Safaricom callback confirmation.",
        )

        return Response(
            {
                "detail": "STK Push sent. Confirm on your phone; payment updates automatically once verified.",
                "payment": PaymentSerializer(payment).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MPesaCallbackView(APIView):
    """
    Idempotent Safaricom Daraja STK Push callback handler.
    Prevents duplicate payment confirmations and only marks paid on ResultCode == 0.
    """
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        stk_callback = request.data.get("Body", {}).get("stkCallback", {})
        checkout_id = stk_callback.get("CheckoutRequestID")
        result_code = stk_callback.get("ResultCode")

        if not checkout_id:
            return Response({"ResultCode": 1, "ResultDesc": "Missing CheckoutRequestID"}, status=status.HTTP_400_BAD_REQUEST)

        payment = Payment.objects.select_for_update().filter(checkout_request_id=checkout_id).first()
        if not payment:
            return Response({"ResultCode": 0, "ResultDesc": "Accepted (unmatched CheckoutRequestID)"})

        # Idempotency: if already confirmed, do not process again
        if payment.status == "confirmed":
            return Response({"ResultCode": 0, "ResultDesc": "Already processed"})

        payment.raw_callback_payload = request.data

        if result_code == 0:
            items = stk_callback.get("CallbackMetadata", {}).get("Item", [])
            meta = {item.get("Name"): item.get("Value") for item in items if "Name" in item}
            receipt = meta.get("MpesaReceiptNumber")
            if receipt and Payment.objects.filter(transaction_reference=receipt).exclude(pk=payment.pk).exists():
                return Response({"ResultCode": 0, "ResultDesc": "Duplicate receipt ignored"})
            payment.status = "confirmed"
            payment.transaction_reference = receipt or payment.transaction_reference
            payment.paid_at = timezone.now()
            payment.save()

            order = payment.order
            if order.outstanding_balance == Decimal("0.00") and order.status == "payment_in_progress":
                old_status = order.status
                order.status = "confirmed"
                order.save(update_fields=["status", "updated_at"])
                OrderStatusHistory.objects.create(
                    order=order,
                    from_status=old_status,
                    to_status="confirmed",
                    note=f"M-Pesa payment confirmed ({receipt}).",
                )
        else:
            payment.status = "failed"
            payment.notes = stk_callback.get("ResultDesc", "M-Pesa transaction failed or cancelled.")
            payment.save()

        return Response({"ResultCode": 0, "ResultDesc": "Callback processed"})


class AdminPaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = Payment.objects.select_related("order").all()

    def perform_create(self, serializer):
        paid_at = serializer.validated_data.get("paid_at")
        status_val = serializer.validated_data.get("status", "confirmed")
        serializer.save(
            recorded_by=self.request.user,
            paid_at=paid_at or (timezone.now() if status_val == "confirmed" else None),
        )
