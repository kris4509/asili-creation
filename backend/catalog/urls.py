from django.urls import path

from catalog.views import (
    ProductPriceQuoteView,
    PublicCategoryListView,
    PublicCollectionListView,
    PublicProductDetailView,
    PublicProductListView,
    PublicSizeListView,
)

urlpatterns = [
    path("categories/", PublicCategoryListView.as_view(), name="catalog-categories"),
    path("collections/", PublicCollectionListView.as_view(), name="catalog-collections"),
    path("sizes/", PublicSizeListView.as_view(), name="catalog-sizes"),
    path("products/", PublicProductListView.as_view(), name="catalog-products"),
    path("products/<slug:slug>/", PublicProductDetailView.as_view(), name="catalog-product-detail"),
    path("products/<slug:slug>/quote/", ProductPriceQuoteView.as_view(), name="catalog-product-quote"),
]
