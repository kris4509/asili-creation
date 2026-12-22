from django.contrib import admin
from orders.models import Order, OrderComplaint, OrderItem, OrderStatusHistory

class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_reference", "customer_name", "customer_phone", "status", "total_amount", "source", "created_at")
    list_filter = ("status", "source", "payment_arrangement")
    inlines = [OrderItemInline]

admin.site.register(OrderStatusHistory)
admin.site.register(OrderComplaint)
