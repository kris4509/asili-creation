import os
import shutil
import django
from PIL import Image, ImageEnhance, ImageFilter

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "asili_backend.settings")
django.setup()

from django.conf import settings
from catalog.models import Product, ProductCategory, ProductCollection, ProductImage, ProductSize

UPLOAD_DIR = r"C:\Users\ADMIN\.gemini\antigravity\brain\99834ccb-6b0f-4882-8eb0-219dbe52c70f\.user_uploaded"
MEDIA_PRODUCTS_DIR = os.path.join(settings.MEDIA_ROOT, "products")
os.makedirs(MEDIA_PRODUCTS_DIR, exist_ok=True)

# 1. Enhance the Rainbow Concentric Spiral Table Mat image
rainbow_path = os.path.join(MEDIA_PRODUCTS_DIR, "rainbow-concentric-spiral-table-mat.jpg")
if os.path.exists(rainbow_path):
    with Image.open(rainbow_path) as img:
        img = img.convert("RGB")
        # Upscale 2x with high-quality Lanczos if small
        if img.width < 1200:
            img = img.resize((img.width * 2, img.height * 2), Image.Resampling.LANCZOS)
        # Subtle sharpen & vibrancy/contrast polish
        img = img.filter(ImageFilter.UnsharpMask(radius=1.5, percent=140, threshold=2))
        img = ImageEnhance.Contrast(img).enhance(1.08)
        img = ImageEnhance.Color(img).enhance(1.10)
        img.save(rainbow_path, "JPEG", quality=93, optimize=True)
    print(f"Enhanced: {rainbow_path}")

# 2. Ensure categories exist
mirrors_cat, _ = ProductCategory.objects.get_or_create(
    slug="beaded-mirrors",
    defaults={
        "name": "Beaded Mirrors",
        "description": "Handcrafted circular mirrors framed in intricate Kenyan glass beadwork and braided rims.",
        "is_active": True,
        "sort_order": 2,
    },
)
clocks_cat, _ = ProductCategory.objects.get_or_create(
    slug="beaded-wall-clocks",
    defaults={
        "name": "Beaded Wall Clocks",
        "description": "Statement wall clocks wrapped in vibrant handcrafted African beadwork.",
        "is_active": True,
        "sort_order": 3,
    },
)

sizes = list(ProductSize.objects.filter(is_active=True))
collections = list(ProductCollection.objects.filter(is_active=True))

def save_clean_product_image(src_name, dst_name, crop_center_ratio=None):
    src_path = os.path.join(UPLOAD_DIR, src_name)
    dst_path = os.path.join(MEDIA_PRODUCTS_DIR, dst_name)
    with Image.open(src_path) as img:
        img = img.convert("RGB")
        if crop_center_ratio is not None:
            # Tighter centered crop to remove distracting edges
            w, h = img.size
            cw = int(w * crop_center_ratio[0])
            ch = int(h * crop_center_ratio[1])
            left = (w - cw) // 2
            top = (h - ch) // 2
            img = img.crop((left, top, left + cw, top + ch))
        img = img.filter(ImageFilter.UnsharpMask(radius=1.0, percent=115, threshold=3))
        img = ImageEnhance.Contrast(img).enhance(1.05)
        img.save(dst_path, "JPEG", quality=92, optimize=True)

NEW_ITEMS = [
    {
        "name": "Rainbow Wave Beaded Mirror",
        "category": mirrors_cat,
        "design_pattern": "Vibrant Wave Swirl",
        "description": "Handcrafted circular wall mirror framed in sweeping waves of turquoise, crimson, ivory, amber, and emerald seed beads with a dark braided border.",
        "base_price": "3500.00",
        "is_featured": True,
        "src": "media_1797925416715_af56962e.jpg",
        "dst": "rainbow-wave-beaded-mirror.jpg",
        "alt": "Rainbow wave handcrafted beaded circular mirror",
        "crop": None,
    },
    {
        "name": "Feather-Edge White & Amber Beaded Mirror",
        "category": mirrors_cat,
        "design_pattern": "Feather Motif Halo",
        "description": "Artisanal circular mirror collection featuring crisp ivory and bronze speckled beadwork accented with hand-stitched amber feather motifs.",
        "base_price": "3500.00",
        "is_featured": False,
        "src": "media_1797925416742_95d06245.jpg",
        "dst": "feather-edge-white-amber-mirror.jpg",
        "alt": "Set of handcrafted white and amber feather-edge beaded mirrors",
        "crop": None,
    },
    {
        "name": "Heritage Multicolor Beaded Wall Clock",
        "category": clocks_cat,
        "design_pattern": "Multicolor Feather Clock",
        "description": "Functional wall clock framed in lively African multicolor glass seed beads and feather-inspired patterns finished with a black braided rim.",
        "base_price": "3000.00",
        "is_featured": True,
        "src": "media_1797925416769_aa56e96e.jpg",
        "dst": "heritage-multicolor-beaded-clock.jpg",
        "alt": "Heritage multicolor handcrafted beaded wall clock",
        "crop": (0.72, 0.96),
    },
    {
        "name": "Ivory & Gold Speckled Beaded Mirror",
        "category": mirrors_cat,
        "design_pattern": "Ivory & Antique Gold",
        "description": "Round wall mirror framed in shimmering ivory and antique gold speckled beads with a dark braided outer edge.",
        "base_price": "3500.00",
        "is_featured": False,
        "src": "media_1797925416773_ac3f3cd1.jpg",
        "dst": "ivory-gold-speckled-mirror.jpg",
        "alt": "Ivory and gold speckled handcrafted beaded mirror",
        "crop": (0.58, 0.96),
    },
]

for item in NEW_ITEMS:
    product, created = Product.objects.update_or_create(
        name=item["name"],
        defaults={
            "category": item["category"],
            "design_pattern": item["design_pattern"],
            "description": item["description"],
            "base_price": item["base_price"],
            "is_featured": item["is_featured"],
            "is_published": True,
            "is_demo": False,
        },
    )
    if sizes:
        product.applicable_sizes.set(sizes)
    if collections:
        product.collections.add(collections[0])

    product.images.all().delete()
    save_clean_product_image(item["src"], item["dst"], item["crop"])
    ProductImage.objects.create(
        product=product,
        image=f"products/{item['dst']}",
        alt_text=item["alt"],
        is_primary=True,
        sort_order=0,
    )
    print(f"{'Created' if created else 'Updated'}: {product.name}")

print("Total published real products:", Product.objects.filter(is_published=True, is_demo=False).count())
