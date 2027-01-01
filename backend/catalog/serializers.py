from rest_framework import serializers

from catalog.models import (
    Product,
    ProductCategory,
    ProductCollection,
    ProductImage,
    ProductSize,
    ProductSizePrice,
    QuantityPriceTier,
)


class ProductSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSize
        fields = ["id", "label", "value_inches", "sort_order", "is_active"]


class ProductCategorySerializer(serializers.ModelSerializer):
    applicable_sizes = ProductSizeSerializer(many=True, read_only=True)
    applicable_size_ids = serializers.PrimaryKeyRelatedField(
        source="applicable_sizes",
        queryset=ProductSize.objects.all(),
        many=True,
        write_only=True,
        required=False,
    )
    products_count = serializers.IntegerField(source="products.count", read_only=True)

    class Meta:
        model = ProductCategory
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image",
            "applicable_sizes",
            "applicable_size_ids",
            "is_active",
            "sort_order",
            "products_count",
        ]
        read_only_fields = ["id", "products_count"]


class ProductCollectionSerializer(serializers.ModelSerializer):
    products_count = serializers.IntegerField(source="products.count", read_only=True)

    class Meta:
        model = ProductCollection
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image",
            "is_featured",
            "is_active",
            "sort_order",
            "products_count",
        ]
        read_only_fields = ["id", "products_count"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "product", "image", "alt_text", "is_primary", "sort_order"]
        read_only_fields = ["id"]


class ProductSizePriceSerializer(serializers.ModelSerializer):
    size_label = serializers.CharField(source="size.label", read_only=True)

    class Meta:
        model = ProductSizePrice
        fields = ["id", "product", "size", "size_label", "price"]
        read_only_fields = ["id", "product"]


class QuantityPriceTierSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuantityPriceTier
        fields = ["id", "product", "min_quantity", "max_quantity", "unit_price", "is_negotiated"]
        read_only_fields = ["id", "product"]


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    primary_image = serializers.SerializerMethodField()
    available_sizes = serializers.SerializerMethodField()
    price_tiers = QuantityPriceTierSerializer(many=True, read_only=True)
    size_prices = ProductSizePriceSerializer(many=True, read_only=True)
    collections = ProductCollectionSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "category",
            "category_name",
            "category_slug",
            "collections",
            "design_pattern",
            "base_price",
            "primary_image",
            "available_sizes",
            "price_tiers",
            "size_prices",
            "is_featured",
            "is_published",
            "is_demo",
            "created_at",
        ]

    def get_primary_image(self, obj):
        img = obj.images.filter(is_primary=True).first() or obj.images.first()
        if not img:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(img.image.url) if request else img.image.url

    def get_available_sizes(self, obj):
        sizes = obj.applicable_sizes.filter(is_active=True)
        if not sizes.exists():
            sizes = obj.category.applicable_sizes.filter(is_active=True)
        return ProductSizeSerializer(sizes, many=True).data


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        source="category", queryset=ProductCategory.objects.all(), write_only=True, required=False
    )
    collection_ids = serializers.PrimaryKeyRelatedField(
        source="collections", queryset=ProductCollection.objects.all(), many=True, write_only=True, required=False
    )
    applicable_size_ids = serializers.PrimaryKeyRelatedField(
        source="applicable_sizes", queryset=ProductSize.objects.all(), many=True, write_only=True, required=False
    )

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + [
            "additional_info",
            "images",
            "size_prices",
            "category_id",
            "collection_ids",
            "applicable_size_ids",
            "updated_at",
        ]
