from decimal import Decimal

from django.db.models import Count, Sum
from django.utils.dateparse import parse_date
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order, OrderItem
from payments.models import Payment


class AdminDashboardOverviewView(APIView):
    """Real database-driven metrics for the owner's dashboard overview."""
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        active_orders = Order.objects.exclude(status="cancelled")
        total_orders = Order.objects.count()
        new_orders = Order.objects.filter(status="pending_confirmation").count()
        in_production = Order.objects.filter(status="in_production").count()
        awaiting_delivery = Order.objects.filter(
            status__in=["production_completed", "ready_for_delivery", "delivery_arranged", "out_for_delivery"]
        ).count()
        completed_orders = Order.objects.filter(status="delivered").count()

        gross_sales = active_orders.aggregate(s=Sum("total_amount"))["s"] or Decimal("0.00")
        total_received = Payment.objects.filter(status="confirmed").aggregate(s=Sum("amount"))["s"] or Decimal("0.00")
        outstanding_balances = sum((o.outstanding_balance for o in active_orders), Decimal("0.00"))

        orders_by_status = list(
            Order.objects.values("status").annotate(count=Count("id")).order_by("-count")
        )

        best_selling = list(
            OrderItem.objects.exclude(order__status="cancelled")
            .values("product_name")
            .annotate(units_sold=Sum("quantity"), revenue=Sum("line_total"))
            .order_by("-units_sold")[:5]
        )

        revenue_by_category = list(
            OrderItem.objects.exclude(order__status="cancelled")
            .filter(product__isnull=False)
            .values("product__category__name")
            .annotate(revenue=Sum("line_total"), units=Sum("quantity"))
            .order_by("-revenue")
        )

        return Response(
            {
                "total_orders": total_orders,
                "new_orders": new_orders,
                "in_production": in_production,
                "awaiting_delivery": awaiting_delivery,
                "completed_orders": completed_orders,
                "total_recorded_sales": str(Decimal(gross_sales).quantize(Decimal("0.01"))),
                "total_payments_received": str(Decimal(total_received).quantize(Decimal("0.01"))),
                "outstanding_balances": str(Decimal(outstanding_balances).quantize(Decimal("0.01"))),
                "orders_by_status": orders_by_status,
                "best_selling_products": [
                    {
                        "product_name": r["product_name"],
                        "units_sold": r["units_sold"] or 0,
                        "revenue": str(Decimal(r["revenue"] or "0.00").quantize(Decimal("0.01"))),
                    }
                    for r in best_selling
                ],
                "revenue_by_category": [
                    {
                        "category": r["product__category__name"],
                        "units": r["units"] or 0,
                        "revenue": str(Decimal(r["revenue"] or "0.00").quantize(Decimal("0.01"))),
                    }
                    for r in revenue_by_category
                ],
                "note": "Figures represent gross recorded sales, not profit (cost data is not tracked).",
            }
        )


class AdminSalesReportView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        qs = Order.objects.exclude(status="cancelled")
        start = parse_date(request.query_params.get("start_date", ""))
        end = parse_date(request.query_params.get("end_date", ""))
        if start:
            qs = qs.filter(created_at__date__gte=start)
        if end:
            qs = qs.filter(created_at__date__lte=end)

        gross = qs.aggregate(s=Sum("total_amount"))["s"] or Decimal("0.00")
        count = qs.count()
        outstanding = sum((o.outstanding_balance for o in qs), Decimal("0.00"))
        return Response(
            {
                "start_date": str(start) if start else None,
                "end_date": str(end) if end else None,
                "order_count": count,
                "gross_sales": str(Decimal(gross).quantize(Decimal("0.01"))),
                "outstanding_balances": str(Decimal(outstanding).quantize(Decimal("0.01"))),
                "note": "Gross sales shown; profit is not calculated without actual cost records.",
            }
        )
