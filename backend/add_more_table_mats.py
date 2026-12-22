import os
import shutil
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "asili_backend.settings")
django.setup()

from django.conf import settings
from catalog.models import Product, ProductCategory, ProductCollection, ProductImage, ProductSize

UPLOAD_DIR = r"C:\Users\ADMIN\.gemini\antigravity\brain\99834ccb-6b0f-4882-8eb0-219dbe52c70f\.user_uploaded"
MEDIA_PRODUCTS_DIR = os.path.join(settings.MEDIA_ROOT, "products")
os.makedirs(MEDIA_PRODUCTS_DIR, exist_ok=True)

table_mats_cat = ProductCategory.objects.get(slug="table-mats")
sizes = list(ProductSize.objects.filter(is_active=True))
collections = list(ProductCollection.objects.filter(is_active=True))

NEW_PRODUCTS = [
    {
        "name": "Sunset Orange & Rainbow Feather Table Mat",
        "design_pattern": "Leather Center & Feather Halo",
        "description": "Smooth matte black center encircled by hand-stitched rainbow feather beadwork and a vibrant sunset orange border with braided trim.",
        "base_price": "1500.00",
        "is_featured": True,
        "image": ("media_1797924929043_9859854e.jpg", "sunset-orange-rainbow-feather-table-mat.jpg", "Sunset orange beaded table mat with black leather center and rainbow feather halo"),
    },
    {
        "name": "Rainbow Concentric Spiral Beaded Table Mat",
        "design_pattern": "Vibrant Rainbow Spiral",
        "description": "A lively full-circle spiral of warm terracotta, turquoise, emerald, ivory, and amber glass seed beads finished with a dark braided edge.",
        "base_price": "1500.00",
        "is_featured": False,
        "image": ("media_1797924929122_0dd1526e.jpg", "rainbow-concentric-spiral-table-mat.jpg", "Rainbow concentric spiral beaded table mats"),
    },
    {
        "name": "Champagne Pearl-Rim & Gold Beaded Table Mat",
        "design_pattern": "Gold Speckle & Pearl Border",
        "description": "Delicate hand-beaded champagne gold and ivory speckled mat edged in lustrous faux pearls for weddings, celebrations, and refined dining.",
        "base_price": "1500.00",
        "is_featured": True,
        "image": ("media_1797924929171_c7322c3a.jpg", "champagne-pearl-rim-gold-table-mat.jpg", "Champagne gold and ivory beaded table mat with pearl rim"),
    },
    {
        "name": "Espresso & Ivory Pinstripe Spiral Table Mat",
        "design_pattern": "Neutral Espresso Pinstripe",
        "description": "Minimalist concentric rings of deep espresso, warm grey, and crisp ivory beads framed by a hand-braided border. Effortlessly complements neutral interiors.",
        "base_price": "1500.00",
        "is_featured": False,
        "image": ("media_1797924929252_729266fa.jpg", "espresso-ivory-pinstripe-table-mat.jpg", "Espresso and ivory pinstripe spiral beaded table mat"),
    },
    {
        "name": "Ivory & Gold Pearl-Edge Candlelight Table Mat",
        "design_pattern": "Luminous Pearl & Gold",
        "description": "Warm antique gold and pearl-ivory alternating beadwork finished with a double-accented pearl rim. Beautiful under warm candlelight.",
        "base_price": "1500.00",
        "is_featured": False,
        "image": ("media_1797924929445_095d85e2.jpg", "ivory-gold-pearl-edge-table-mat.jpg", "Ivory and gold pearl-edge beaded table mats styled with candlelight"),
    },
    {
        "name": "Solid Antique Gold Beaded Table Mat",
        "design_pattern": "Pure Antique Gold",
        "description": "A timeless full-surface antique gold beaded charger mat that catches warm light at every angle. Perfect as a statement base for dinner plates.",
        "base_price": "1500.00",
        "is_featured": False,
        "image": ("media_1797924929479_a1aaacd2.jpg", "solid-antique-gold-table-mat.jpg", "Solid antique gold beaded table mat"),
    },
]

for p_data in NEW_PRODUCTS:
    product, created = Product.objects.update_or_create(
        name=p_data["name"],
        defaults={
            "category": table_mats_cat,
            "design_pattern": p_data["design_pattern"],
            "description": p_data["description"],
            "base_price": p_data["base_price"],
            "is_featured": p_data["is_featured"],
            "is_published": True,
            "is_demo": False,
        },
    )
    if sizes:
        product.applicable_sizes.set(sizes)
    if collections:
        product.collections.add(collections[0])

    product.images.all().delete()
    src_name, dst_name, alt_text = p_data["image"]
    shutil.copy2(os.path.join(UPLOAD_DIR, src_name), os.path.join(MEDIA_PRODUCTS_DIR, dst_name))
    ProductImage.objects.create(
        product=product,
        image=f"products/{dst_name}",
        alt_text=alt_text,
        is_primary=True,
        sort_order=0,
    )
    print(f"{'Created' if created else 'Updated'}: {product.name}")

print("Total published real products:", Product.objects.filter(is_published=True, is_demo=False).count())
