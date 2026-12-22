from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from accounts.views import AdminCustomerListView
from analytics.views import AdminDashboardOverviewView, AdminSalesReportView
from asili_backend.views import health_check
from catalog.views import (
    AdminCategoryViewSet,
    AdminCollectionViewSet,
    AdminProductImageViewSet,
    AdminProductViewSet,
    AdminSizeViewSet,
)
from delivery.views import AdminDeliveryZoneViewSet, PublicDeliveryZoneListView
from orders.views import AdminOrderViewSet
from payments.views import AdminPaymentViewSet
from settings_app.views import AdminStoreSettingsView, PublicStoreSettingsView

admin_router = DefaultRouter()
admin_router.register("sizes", AdminSizeViewSet, basename="admin-sizes")
admin_router.register("categories", AdminCategoryViewSet, basename="admin-categories")
admin_router.register("collections", AdminCollectionViewSet, basename="admin-collections")
admin_router.register("products", AdminProductViewSet, basename="admin-products")
admin_router.register("product-images", AdminProductImageViewSet, basename="admin-product-images")
admin_router.register("orders", AdminOrderViewSet, basename="admin-orders")
admin_router.register("payments", AdminPaymentViewSet, basename="admin-payments")
admin_router.register("delivery-zones", AdminDeliveryZoneViewSet, basename="admin-delivery-zones")

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/catalog/", include("catalog.urls")),
    path("api/cart/", include("cart.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/payments/", include("payments.urls")),
    path("api/delivery/zones/", PublicDeliveryZoneListView.as_view(), name="public-delivery-zones"),
    path("api/settings/", PublicStoreSettingsView.as_view(), name="public-store-settings"),
    # Protected Admin Dashboard APIs
    path("api/admin/overview/", AdminDashboardOverviewView.as_view(), name="admin-overview"),
    path("api/admin/reports/sales/", AdminSalesReportView.as_view(), name="admin-sales-report"),
    path("api/admin/customers/", AdminCustomerListView.as_view(), name="admin-customers"),
    path("api/admin/settings/", AdminStoreSettingsView.as_view(), name="admin-store-settings"),
    path("api/admin/", include(admin_router.urls)),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
