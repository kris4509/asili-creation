from django.urls import path

from orders.views import (
    CheckoutView,
    CustomerOrderDetailView,
    CustomerOrderListView,
    GuestTrackOrderView,
)

urlpatterns = [
    path("checkout/", CheckoutView.as_view(), name="orders-checkout"),
    path("mine/", CustomerOrderListView.as_view(), name="orders-mine"),
    path("mine/<str:order_reference>/", CustomerOrderDetailView.as_view(), name="orders-mine-detail"),
    path("track/", GuestTrackOrderView.as_view(), name="orders-track-guest"),
]
