from django.contrib import admin

from catalog.models import (
    Product,
    ProductCategory,
    ProductCollection,
    ProductImage,
    ProductSize,
    ProductSizePrice,
    QuantityPriceTier,
)


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


class ProductSizePriceInline(admin.TabularInline):
    model = ProductSizePrice
    extra = 1


class QuantityPriceTierInline(admin.TabularInline):
    model = QuantityPriceTier
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "base_price", "is_featured", "is_published", "is_demo")
    list_filter = ("category", "is_featured", "is_published", "is_demo")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductImageInline, ProductSizePriceInline, QuantityPriceTierInline]


admin.site.register(ProductCategory)
admin.site.register(ProductCollection)
admin.site.register(ProductSize)
