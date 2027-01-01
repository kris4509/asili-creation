"""
Single-source-of-truth pricing engine for Asili Creations.
Frontend prices are never trusted; all unit prices, bulk tiers, and totals
are computed here using Decimal arithmetic.
"""
from decimal import Decimal
from typing import Optional

from catalog.models import Product, ProductSize, ProductSizePrice, QuantityPriceTier


def calculate_item_pricing(
    product: Product,
    quantity: int,
    size: Optional[ProductSize] = None,
) -> dict:
    """
    Calculate authoritative unit price, bulk tier applied, and line total.
    Priority:
      1. ProductSizePrice override for the selected size (if present)
      2. Matching QuantityPriceTier (if is_negotiated=True -> negotiated, else tier.unit_price)
      3. Product.base_price
    """
    qty = max(int(quantity), 1)

    base_unit = Decimal(product.base_price)
    size_override = None
    if size is not None:
        size_override = ProductSizePrice.objects.filter(product=product, size=size).first()
        if size_override:
            base_unit = Decimal(size_override.price)

    tiers = list(product.price_tiers.all().order_by("min_quantity"))
    matched_tier: Optional[QuantityPriceTier] = None
    for tier in tiers:
        if qty >= tier.min_quantity and (tier.max_quantity is None or qty <= tier.max_quantity):
            matched_tier = tier
            break

    is_negotiated = False
    unit_price: Optional[Decimal] = base_unit
    tier_label: Optional[str] = None

    if matched_tier and not (size is not None and size_override):
        upper = f"-{matched_tier.max_quantity}" if matched_tier.max_quantity else "+"
        tier_label = f"{matched_tier.min_quantity}{upper} pcs"
        if matched_tier.is_negotiated:
            is_negotiated = True
            unit_price = None
        elif matched_tier.unit_price is not None:
            unit_price = Decimal(matched_tier.unit_price)

    line_total = (unit_price * qty).quantize(Decimal("0.01")) if unit_price is not None else Decimal("0.00")

    return {
        "base_unit_price": base_unit.quantize(Decimal("0.01")),
        "unit_price": unit_price.quantize(Decimal("0.01")) if unit_price is not None else None,
        "quantity": qty,
        "line_total": line_total,
        "is_negotiated": is_negotiated,
        "tier_applied": tier_label,
        "bulk_discount_applied": bool(matched_tier and not is_negotiated and unit_price is not None and unit_price < base_unit),
    }
