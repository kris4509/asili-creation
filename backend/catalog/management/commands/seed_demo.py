from io import BytesIO
from decimal import Decimal

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageDraw

from catalog.models import (
    Product,
    ProductCategory,
    ProductCollection,
    ProductImage,
    ProductSize,
    QuantityPriceTier,
)
from delivery.models import DeliveryZone
from settings_app.models import StoreSettings


def _make_editorial_placeholder(label: str, bg_hex: str, accent_hex: str) -> ContentFile:
    img = Image.new("RGB", (900, 900), bg_hex)
    draw = ImageDraw.Draw(img)
    # Subtle concentric geometric motif evoking woven beadwork
    cx, cy = 450, 450
    for r, w in [(340, 2), (295, 10), (240, 3), (185, 14), (120, 4)]:
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=accent_hex, width=w)
    draw.rectangle((60, 60, 840, 840), outline=accent_hex, width=2)
    draw.text((cx - 120, 770), f"ASILI CREATIONS - {label}", fill=accent_hex)
    buf = BytesIO()
    img.save(buf, format="JPEG", quality=88)
    return ContentFile(buf.getvalue(), name=f"{label.lower().replace(' ', '-')}.jpg")


class Command(BaseCommand):
    help = "Seeds initial categories, sizes, store settings, and clearly-labelled DEMO products."

    def handle(self, *args, **options):
        StoreSettings.get_solo()

        # Table mats use 4-14 inches; clocks and mirrors use 16-24 inches.
        mat_sizes = []
        for idx, inch in enumerate([4, 6, 8, 10, 12, 14]):
            s, _ = ProductSize.objects.get_or_create(
                label=f"{inch} inches",
                defaults={"value_inches": Decimal(inch), "sort_order": idx},
            )
            mat_sizes.append(s)

        frame_sizes = []
        for idx, inch in enumerate([16, 18, 20, 22, 24], start=10):
            s, _ = ProductSize.objects.get_or_create(
                label=f"{inch} inches",
                defaults={"value_inches": Decimal(inch), "sort_order": idx},
            )
            frame_sizes.append(s)

        # Core categories
        mats_cat, _ = ProductCategory.objects.get_or_create(
            name="Table Mats",
            defaults={
                "description": "Handcrafted lifted/partly beaded and fully beaded table mats.",
                "sort_order": 1,
            },
        )
        mats_cat.applicable_sizes.set(mat_sizes)

        clocks_cat, _ = ProductCategory.objects.get_or_create(
            slug="beaded-wall-clocks",
            defaults={
                "name": "Beaded Wall Clocks",
                "description": "Statement wall clocks wrapped in vibrant handcrafted African beadwork.",
                "sort_order": 4,
            },
        )
        clocks_cat.applicable_sizes.set(frame_sizes)

        mirrors_cat, _ = ProductCategory.objects.get_or_create(
            slug="beaded-mirrors",
            defaults={
                "name": "Beaded Mirrors",
                "description": "Handcrafted circular mirrors framed in intricate Kenyan glass beadwork.",
                "sort_order": 5,
            },
        )
        mirrors_cat.applicable_sizes.set(frame_sizes)

        # Sample collections (clearly editable from admin)
        heritage_col, _ = ProductCollection.objects.get_or_create(
            name="Heritage Neutrals (Sample)",
            defaults={
                "description": "Warm sand, ivory, and earth-toned beadwork inspired by Kenyan craft.",
                "is_featured": True,
                "sort_order": 1,
            },
        )
        gold_col, _ = ProductCollection.objects.get_or_create(
            name="Golden Savannah (Sample)",
            defaults={
                "description": "Refined champagne-gold accents crafted for dining and living spaces.",
                "is_featured": True,
                "sort_order": 2,
            },
        )

        # Clearly labelled DEMO products (prices are illustrative placeholders only)
        demo_products = [
            {
                "name": "[DEMO] Lifted Beaded Table Mat — Earth Weave",
                "category": mats_cat,
                "collections": [heritage_col],
                "sizes": mat_sizes,
                "design_pattern": "Lifted / Partly Beaded Radial Pattern",
                "base_price": Decimal("500.00"),
                "description": "SAMPLE PRODUCT: Illustrative listing showing how a partly beaded table mat appears. Replace name, photos, and pricing in Admin Dashboard.",
                "is_featured": True,
                "bg": "#ECE4D6",
                "accent": "#79543C",
                "label": "DEMO-MAT-1",
            },
            {
                "name": "[DEMO] Fully Beaded Table Mat — Savanna Halo",
                "category": mats_cat,
                "collections": [gold_col],
                "sizes": mat_sizes,
                "design_pattern": "Fully Beaded Concentric Motif",
                "base_price": Decimal("850.00"),
                "description": "SAMPLE PRODUCT: Illustrative listing for a fully beaded table mat. Replace with real product details and pricing from Admin Dashboard.",
                "is_featured": True,
                "bg": "#292521",
                "accent": "#B58A46",
                "label": "DEMO-MAT-2",
            },
            {
                "name": "[DEMO] Beaded Wall Clock — Rift Horizon",
                "category": clocks_cat,
                "collections": [heritage_col, gold_col],
                "sizes": frame_sizes,
                "design_pattern": "Hand-strung Geometric Clock Border",
                "base_price": Decimal("2400.00"),
                "description": "SAMPLE PRODUCT: Illustrative listing for a beaded wall clock. Actual sizes and prices are managed in Admin Dashboard.",
                "is_featured": True,
                "bg": "#C8B49A",
                "accent": "#292521",
                "label": "DEMO-CLOCK-1",
            },
            {
                "name": "[DEMO] Beaded Mirror — Warm Ochre",
                "category": mirrors_cat,
                "collections": [heritage_col],
                "sizes": frame_sizes,
                "design_pattern": "Layered Earth & Sand Beadwork",
                "base_price": Decimal("2200.00"),
                "description": "SAMPLE PRODUCT: Illustrative listing for a beaded mirror. Replace with verified photography and business pricing before launch.",
                "is_featured": False,
                "bg": "#79543C",
                "accent": "#F6F1E7",
                "label": "DEMO-MIRROR-1",
            },
        ]

        for item in demo_products:
            product, created = Product.objects.get_or_create(
                name=item["name"],
                defaults={
                    "category": item["category"],
                    "design_pattern": item["design_pattern"],
                    "base_price": item["base_price"],
                    "description": item["description"],
                    "is_featured": item["is_featured"],
                    "is_published": True,
                    "is_demo": True,
                },
            )
            if created:
                product.collections.set(item["collections"])
                product.applicable_sizes.set(item["sizes"])
                ProductImage.objects.create(
                    product=product,
                    image=_make_editorial_placeholder(item["label"], item["bg"], item["accent"]),
                    alt_text=item["name"],
                    is_primary=True,
                )
                # Illustrative bulk tiers (editable in admin)
                QuantityPriceTier.objects.create(
                    product=product, min_quantity=1, max_quantity=4, unit_price=item["base_price"]
                )
                QuantityPriceTier.objects.create(
                    product=product,
                    min_quantity=5,
                    max_quantity=9,
                    unit_price=(item["base_price"] * Decimal("0.90")).quantize(Decimal("0.01")),
                )
                QuantityPriceTier.objects.create(
                    product=product,
                    min_quantity=10,
                    max_quantity=19,
                    unit_price=(item["base_price"] * Decimal("0.80")).quantize(Decimal("0.01")),
                )
                QuantityPriceTier.objects.create(
                    product=product, min_quantity=20, max_quantity=None, unit_price=None, is_negotiated=True
                )

        # Sample Nakuru local delivery zones (clearly editable; charge=0 placeholder until owner confirms)
        for idx, name in enumerate(["Nakuru CBD (Configure Charge)", "Milimani (Configure Charge)", "Section 58 (Configure Charge)"]):
            DeliveryZone.objects.get_or_create(
                name=name,
                county="Nakuru",
                defaults={"charge": Decimal("0.00"), "notes": "Sample zone — update charge in Admin Settings.", "sort_order": idx},
            )

        self.stdout.write(self.style.SUCCESS("Seeded initial categories, sizes, and clearly-labelled DEMO data."))
