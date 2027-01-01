from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import (
    Product,
    ProductCategory,
    ProductCollection,
    ProductImage,
    ProductSize,
    ProductSizePrice,
    QuantityPriceTier,
)
from catalog.serializers import (
    ProductCategorySerializer,
    ProductCollectionSerializer,
    ProductDetailSerializer,
    ProductImageSerializer,
    ProductListSerializer,
    ProductSizePriceSerializer,
    ProductSizeSerializer,
    QuantityPriceTierSerializer,
)
from catalog.services import calculate_item_pricing


class PublicCategoryListView(generics.ListAPIView):
    serializer_class = ProductCategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return ProductCategory.objects.filter(is_active=True).prefetch_related("applicable_sizes")


class PublicCollectionListView(generics.ListAPIView):
    serializer_class = ProductCollectionSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        qs = ProductCollection.objects.filter(is_active=True)
        if self.request.query_params.get("featured") == "true":
            qs = qs.filter(is_featured=True)
        return qs


class PublicSizeListView(generics.ListAPIView):
    serializer_class = ProductSizeSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return ProductSize.objects.filter(is_active=True)


class PublicProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = (
            Product.objects.filter(is_published=True, category__is_active=True)
            .select_related("category")
            .prefetch_related("images", "collections", "applicable_sizes", "price_tiers", "size_prices__size")
        )
        params = self.request.query_params

        category = params.get("category")
        if category:
            qs = qs.filter(category__slug=category)

        collection = params.get("collection")
        if collection:
            qs = qs.filter(collections__slug=collection)

        size = params.get("size")
        if size:
            qs = qs.filter(Q(applicable_sizes__id=size) | Q(applicable_sizes__isnull=True, category__applicable_sizes__id=size)).distinct()

        min_price = params.get("min_price")
        if min_price:
            qs = qs.filter(base_price__gte=min_price)

        max_price = params.get("max_price")
        if max_price:
            qs = qs.filter(base_price__lte=max_price)

        featured = params.get("featured")
        if featured == "true":
            qs = qs.filter(is_featured=True)

        search = params.get("search")
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(design_pattern__icontains=search)
            )

        sort = params.get("sort", "newest")
        sort_map = {
            "price_asc": "base_price",
            "price_desc": "-base_price",
            "newest": "-created_at",
            "featured": "-is_featured",
        }
        qs = qs.order_by(sort_map.get(sort, "-created_at"))
        return qs


class PublicProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"

    def get_queryset(self):
        return (
            Product.objects.filter(is_published=True)
            .select_related("category")
            .prefetch_related("images", "collections", "applicable_sizes", "price_tiers", "size_prices__size")
        )


class ProductPriceQuoteView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, slug):
        product = get_object_or_404(Product, slug=slug, is_published=True)
        try:
            quantity = int(request.query_params.get("quantity", 1))
        except ValueError:
            return Response({"detail": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)
        size = None
        size_id = request.query_params.get("size_id")
        if size_id:
            size = get_object_or_404(ProductSize, pk=size_id)
        quote = calculate_item_pricing(product, quantity, size)
        return Response(
            {
                "product": product.slug,
                "size_id": size.id if size else None,
                "size_label": size.label if size else None,
                "quantity": quote["quantity"],
                "base_unit_price": str(quote["base_unit_price"]),
                "unit_price": str(quote["unit_price"]) if quote["unit_price"] is not None else None,
                "line_total": str(quote["line_total"]),
                "is_negotiated": quote["is_negotiated"],
                "tier_applied": quote["tier_applied"],
                "bulk_discount_applied": quote["bulk_discount_applied"],
            }
        )


# --- Admin ViewSets ---

class AdminSizeViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSizeSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = ProductSize.objects.all()
    pagination_class = None


class AdminCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = ProductCategorySerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = ProductCategory.objects.all().prefetch_related("applicable_sizes")
    pagination_class = None


class AdminCollectionViewSet(viewsets.ModelViewSet):
    serializer_class = ProductCollectionSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = ProductCollection.objects.all()
    pagination_class = None


class AdminProductViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAdminUser]
    queryset = (
        Product.objects.all()
        .select_related("category")
        .prefetch_related("images", "collections", "applicable_sizes", "price_tiers", "size_prices__size")
    )

    def get_serializer_class(self):
        if self.action == "list":
            return ProductListSerializer
        return ProductDetailSerializer

    @action(detail=True, methods=["post"], url_path="images")
    def upload_image(self, request, pk=None):
        product = self.get_object()
        image = request.FILES.get("image")
        if not image:
            return Response({"detail": "Image file is required."}, status=status.HTTP_400_BAD_REQUEST)
        if image.size > 5 * 1024 * 1024:
            return Response({"detail": "Image must be smaller than 5MB."}, status=status.HTTP_400_BAD_REQUEST)
        is_primary = str(request.data.get("is_primary", "")).lower() in ("true", "1", "yes")
        if is_primary:
            ProductImage.objects.filter(product=product).update(is_primary=False)
        img = ProductImage.objects.create(
            product=product,
            image=image,
            alt_text=request.data.get("alt_text", product.name),
            is_primary=is_primary or not product.images.exists(),
        )
        return Response(ProductImageSerializer(img, context={"request": request}).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="tiers")
    def set_tiers(self, request, pk=None):
        product = self.get_object()
        tiers_data = request.data.get("tiers", [])
        product.price_tiers.all().delete()
        created = []
        for t in tiers_data:
            serializer = QuantityPriceTierSerializer(data=t)
            serializer.is_valid(raise_exception=True)
            obj = serializer.save(product=product)
            created.append(QuantityPriceTierSerializer(obj).data)
        return Response(created, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="size-prices")
    def set_size_prices(self, request, pk=None):
        product = self.get_object()
        prices_data = request.data.get("size_prices", [])
        product.size_prices.all().delete()
        created = []
        for sp in prices_data:
            serializer = ProductSizePriceSerializer(data=sp)
            serializer.is_valid(raise_exception=True)
            obj = serializer.save(product=product)
            created.append(ProductSizePriceSerializer(obj).data)
        return Response(created, status=status.HTTP_200_OK)


class AdminProductImageViewSet(viewsets.ModelViewSet):
    serializer_class = ProductImageSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = ProductImage.objects.all()
