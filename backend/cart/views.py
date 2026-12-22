import uuid
from decimal import Decimal

from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from cart.models import Cart, CartItem
from catalog.models import Product, ProductSize
from catalog.services import calculate_item_pricing


def get_or_create_cart(request) -> Cart:
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return cart
    token_header = request.headers.get("X-Cart-Token", "").strip()
    if token_header:
        try:
            token_uuid = uuid.UUID(token_header)
            cart = Cart.objects.filter(cart_token=token_uuid, user__isnull=True).first()
            if cart:
                return cart
        except ValueError:
            pass
    return Cart.objects.create()


def serialize_cart(cart: Cart, request=None) -> dict:
    items_data = []
    subtotal = Decimal("0.00")
    has_negotiated = False

    for item in cart.items.select_related("product", "size").prefetch_related("product__images", "product__price_tiers"):
        pricing = calculate_item_pricing(item.product, item.quantity, item.size)
        subtotal += pricing["line_total"]
        if pricing["is_negotiated"]:
            has_negotiated = True

        img = item.product.images.filter(is_primary=True).first() or item.product.images.first()
        image_url = None
        if img:
            image_url = request.build_absolute_uri(img.image.url) if request else img.image.url

        sizes = item.product.applicable_sizes.filter(is_active=True)
        if not sizes.exists():
            sizes = item.product.category.applicable_sizes.filter(is_active=True)

        items_data.append(
            {
                "id": item.id,
                "product_id": item.product.id,
                "product_name": item.product.name,
                "product_slug": item.product.slug,
                "primary_image": image_url,
                "size_id": item.size.id if item.size else None,
                "size_label": item.size.label if item.size else None,
                "available_sizes": [{"id": s.id, "label": s.label} for s in sizes],
                "quantity": item.quantity,
                "base_unit_price": str(pricing["base_unit_price"]),
                "unit_price": str(pricing["unit_price"]) if pricing["unit_price"] is not None else None,
                "line_total": str(pricing["line_total"]),
                "is_negotiated": pricing["is_negotiated"],
                "tier_applied": pricing["tier_applied"],
                "bulk_discount_applied": pricing["bulk_discount_applied"],
            }
        )

    return {
        "cart_token": str(cart.cart_token),
        "items": items_data,
        "item_count": sum(i["quantity"] for i in items_data),
        "subtotal": str(subtotal.quantize(Decimal("0.01"))),
        "has_negotiated_items": has_negotiated,
    }


class CartDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        cart = get_or_create_cart(request)
        return Response(serialize_cart(cart, request))

    def delete(self, request):
        cart = get_or_create_cart(request)
        cart.items.all().delete()
        return Response(serialize_cart(cart, request))


class CartAddItemView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        cart = get_or_create_cart(request)
        product_id = request.data.get("product_id")
        size_id = request.data.get("size_id")
        try:
            quantity = max(int(request.data.get("quantity", 1)), 1)
        except (TypeError, ValueError):
            return Response({"detail": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, pk=product_id, is_published=True)
        size = get_object_or_404(ProductSize, pk=size_id) if size_id else None

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            size=size,
            defaults={"quantity": quantity},
        )
        if not created:
            item.quantity += quantity
            item.save()

        return Response(serialize_cart(cart, request), status=status.HTTP_201_CREATED)


class CartItemDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request, item_id):
        cart = get_or_create_cart(request)
        item = get_object_or_404(CartItem, pk=item_id, cart=cart)

        if "quantity" in request.data:
            try:
                qty = int(request.data["quantity"])
            except (TypeError, ValueError):
                return Response({"detail": "Invalid quantity."}, status=status.HTTP_400_BAD_REQUEST)
            if qty <= 0:
                item.delete()
                return Response(serialize_cart(cart, request))
            item.quantity = qty

        if "size_id" in request.data:
            size_id = request.data["size_id"]
            item.size = get_object_or_404(ProductSize, pk=size_id) if size_id else None

        item.save()
        return Response(serialize_cart(cart, request))

    def delete(self, request, item_id):
        cart = get_or_create_cart(request)
        item = get_object_or_404(CartItem, pk=item_id, cart=cart)
        item.delete()
        return Response(serialize_cart(cart, request))
