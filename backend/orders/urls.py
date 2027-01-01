from django.urls import path

from orders.views import (
    CheckoutView,
    CustomerOrderDetailView,
    CustomerOrderListView,
    GuestTrackOrderView,
    OrderRecoveryRequestView,
    OrderRecoveryVerifyView,
)

urlpatterns = [
    path("checkout/", CheckoutView.as_view(), name="orders-checkout"),
    path("mine/", CustomerOrderListView.as_view(), name="orders-mine"),
    path("mine/<str:order_reference>/", CustomerOrderDetailView.as_view(), name="orders-mine-detail"),
    path("track/", GuestTrackOrderView.as_view(), name="orders-track-guest"),
    path("recover/request/", OrderRecoveryRequestView.as_view(), name="orders-recover-request"),
    path("recover/verify/", OrderRecoveryVerifyView.as_view(), name="orders-recover-verify"),
]
