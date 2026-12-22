import hashlib
import os
import re
import django
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "asili_backend.settings")
django.setup()

from django.conf import settings
from django.utils.text import slugify
from catalog.models import Product, ProductCategory, ProductCollection, ProductImage, ProductSize

UPLOAD_ROOT = r"C:\Users\ADMIN\Downloads\Asili creations\product_uploads"
MEDIA_PRODUCTS_DIR = os.path.join(settings.MEDIA_ROOT, "products")
os.makedirs(MEDIA_PRODUCTS_DIR, exist_ok=True)

CATEGORY_MAP = {
    "table_mats": ("table-mats", "Table Mats", "Handcrafted Kenyan beaded table mats made with durable braided rims and vibrant glass seed beads.", "1500.00", 1),
    "coasters": ("coasters", "Coasters", "Handcrafted beaded coaster sets to complement your dining and coffee tables.", "800.00", 2),
    "wall arts": ("wall-art", "Wall Art", "Artisanal beaded wall art pieces bringing African heritage and texture to your walls.", "4000.00", 3),
    "wall_clocks": ("beaded-wall-clocks", "Beaded Wall Clocks", "Statement wall clocks wrapped in vibrant handcrafted African beadwork.", "3000.00", 4),
    "mirrors": ("beaded-mirrors", "Beaded Mirrors", "Handcrafted circular mirrors framed in intricate Kenyan glass beadwork and braided rims.", "3500.00", 5),
    "other": ("handcrafted-decor", "Handcrafted Décor", "Unique handcrafted beaded home décor pieces by Asili Creations.", "2000.00", 6),
}

LABEL_SINGULAR = {
    "table_mats": "Beaded Table Mat",
    "coasters": "Beaded Coaster Set",
    "wall arts": "Beaded Wall Art",
    "wall_clocks": "Beaded Wall Clock",
    "mirrors": "Beaded Mirror",
    "other": "Handcrafted Décor Piece",
}

sizes = list(ProductSize.objects.filter(is_active=True))
collections = list(ProductCollection.objects.filter(is_active=True))

def enhance_and_save(src_path, dst_path):
    with Image.open(src_path) as img:
        img = ImageOps.exif_transpose(img).convert("RGB")
        w, h = img.size
        max_dim = max(w, h)
        # Upscale low-res images cleanly so they look sharp on the storefront
        if max_dim < 1000:
            scale = 1200 / max_dim
            img = img.resize((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
        # Subtle sharpening and color/contrast polish
        img = img.filter(ImageFilter.UnsharpMask(radius=1.3, percent=130, threshold=2))
        img = ImageEnhance.Contrast(img).enhance(1.06)
        img = ImageEnhance.Color(img).enhance(1.08)
        img.save(dst_path, "JPEG", quality=92, optimize=True)

def friendly_name(folder, filename, counter):
    stem = os.path.splitext(filename)[0]
    singular = LABEL_SINGULAR.get(folder, "Handcrafted Piece")
    # Use descriptive custom names if not a generic WhatsApp filename
    if not stem.lower().startswith("whatsapp"):
        cleaned = re.sub(r"[_-]+", " ", stem).strip().title()
        return f"{cleaned} {singular}"
    return f"Asili {singular} #{counter:02d}"

seen_hashes = set()
# Pre-hash existing product images so we skip exact duplicates
for existing_img in os.listdir(MEDIA_PRODUCTS_DIR):
    p = os.path.join(MEDIA_PRODUCTS_DIR, existing_img)
    if os.path.isfile(p):
        with open(p, "rb") as f:
            seen_hashes.add(hashlib.md5(f.read()).hexdigest())

created_count = 0
skipped_count = 0

for folder, (slug, cat_name, cat_desc, default_price, sort_order) in CATEGORY_MAP.items():
    folder_path = os.path.join(UPLOAD_ROOT, folder)
    if not os.path.isdir(folder_path):
        continue

    category, _ = ProductCategory.objects.get_or_create(
        slug=slug,
        defaults={
            "name": cat_name,
            "description": cat_desc,
            "is_active": True,
            "sort_order": sort_order,
        },
    )

    files = sorted(
        f for f in os.listdir(folder_path)
        if os.path.splitext(f)[1].lower() in {".jpg", ".jpeg", ".png", ".webp"}
    )
    counter = 1
    for filename in files:
        src_path = os.path.join(folder_path, filename)
        with open(src_path, "rb") as f:
            file_hash = hashlib.md5(f.read()).hexdigest()
        if file_hash in seen_hashes:
            skipped_count += 1
            continue
        seen_hashes.add(file_hash)

        name = friendly_name(folder, filename, counter)
        counter += 1

        # Ensure unique name if needed
        base_name = name
        n = 2
        while Product.objects.filter(name=name).exists():
            name = f"{base_name} ({n})"
            n += 1

        dst_name = f"{slugify(name)}-{file_hash[:6]}.jpg"
        dst_path = os.path.join(MEDIA_PRODUCTS_DIR, dst_name)
        enhance_and_save(src_path, dst_path)

        product = Product.objects.create(
            name=name,
            category=category,
            design_pattern="Handcrafted Beadwork",
            description=f"{cat_desc} Each piece is handmade to order in Nakuru, Kenya.",
            base_price=default_price,
            is_featured=False,
            is_published=True,
            is_demo=False,
        )
        if sizes:
            product.applicable_sizes.set(sizes)
        if collections:
            product.collections.add(collections[0])

        ProductImage.objects.create(
            product=product,
            image=f"products/{dst_name}",
            alt_text=name,
            is_primary=True,
            sort_order=0,
        )
        created_count += 1

print(f"Imported & enhanced {created_count} new products. Skipped {skipped_count} duplicates.")
print("Total published real products:", Product.objects.filter(is_published=True, is_demo=False).count())
