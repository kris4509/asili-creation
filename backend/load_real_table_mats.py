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

# 1. Ensure Table Mats category exists
table_mats_cat, _ = ProductCategory.objects.get_or_create(
    slug="table-mats",
    defaults={
        "name": "Table Mats",
        "description": "Handcrafted Kenyan beaded table mats made with durable braided leather-look rims and vibrant glass seed beads.",
        "is_active": True,
        "sort_order": 1,
    },
)

sizes = list(ProductSize.objects.filter(is_active=True))
collections = list(ProductCollection.objects.filter(is_active=True))

# 2. Remove existing demo products so real table mats replace them on the site
deleted_count, _ = Product.objects.filter(is_demo=True).delete()
print(f"Removed {deleted_count} demo product records.")

# 3. Real table mat products mapped to the 14 clean uploaded photos
#    (Note: media_1797923929942_6af7b42d.jpg skipped due to third-party watermark.)
PRODUCTS = [
    {
        "name": "Ivory & Gold Speckled Beaded Table Mat",
        "design_pattern": "Ivory & Antique Gold Speckle",
        "description": "Hand-beaded circular table mat featuring shimmering ivory and antique gold concentric rings finished with a dark braided espresso rim. Ideal for formal dining tables and intimate gatherings.",
        "base_price": "1500.00",
        "is_featured": True,
        "images": [
            ("media_1797923929504_eacdfe08.jpg", "ivory-gold-speckled-table-mat-styled.jpg", "Ivory and gold speckled beaded table mats on a dark wooden dining table"),
            ("media_1797923929648_f9c45dec.jpg", "ivory-gold-speckled-table-mat-stack.jpg", "Stack of four ivory and gold speckled beaded table mats"),
            ("media_1797923929681_cbc58ecb.jpg", "ivory-gold-speckled-table-mat-pair.jpg", "Pair of ivory and gold speckled beaded table mats"),
        ],
    },
    {
        "name": "Sapphire Blue & Gold Beaded Table Mat",
        "design_pattern": "Sapphire & Gold Concentric",
        "description": "Striking sapphire blue glass seed beads accented with warm metallic gold bands and framed by a deep navy braided border. Handcrafted to elevate modern and classic dining spaces.",
        "base_price": "1500.00",
        "is_featured": True,
        "images": [
            ("media_1797923929526_6a8747ae.jpg", "sapphire-blue-gold-table-mat.jpg", "Sapphire blue and gold beaded table mat with matching coaster"),
        ],
    },
    {
        "name": "Bronze, Ivory & Espresso Confetti Table Mat",
        "design_pattern": "Warm Earth Confetti",
        "description": "A rich mosaic of bronze, ivory, espresso, and antique gold beads arranged in timeless circular bands with a sturdy braided edge.",
        "base_price": "1500.00",
        "is_featured": True,
        "images": [
            ("media_1797923929572_8d6c12bc.jpg", "bronze-espresso-confetti-table-mat-set.jpg", "Set of five bronze, ivory, and espresso confetti beaded table mats"),
            ("media_1797923929883_a30a80dd.jpg", "bronze-espresso-confetti-table-mat-rack.jpg", "Bronze and gold beaded table mats displayed on a rack"),
            ("media_1797923929933_f2d83586.jpg", "bronze-espresso-confetti-table-mat-closeup.jpg", "Close-up of bronze and gold speckled beaded table mats"),
        ],
    },
    {
        "name": "Midnight Black & Gold Rim Table Mat",
        "design_pattern": "Midnight Black & Gold Band",
        "description": "Minimalist luxury handcrafted in deep jet-black glass beads encircled by a bold luminous gold border. Pairs effortlessly with stoneware, linen, and brass tableware.",
        "base_price": "1500.00",
        "is_featured": True,
        "images": [
            ("media_1797923929612_aaf2b717.jpg", "midnight-black-gold-rim-table-mat.jpg", "Midnight black beaded table mat with gold rim"),
        ],
    },
    {
        "name": "Silver & Copper Trim Spiral Table Mat",
        "design_pattern": "Metallic Silver Spiral",
        "description": "Sleek metallic silver concentric beadwork framed by a warm copper band and black braided border for contemporary dining settings.",
        "base_price": "1500.00",
        "is_featured": False,
        "images": [
            ("media_1797923929620_367f8214.jpg", "silver-copper-trim-table-mat.jpg", "Silver and copper trim spiral beaded table mats"),
        ],
    },
    {
        "name": "Espresso Leather & Tri-Tone Rim Table Mat",
        "design_pattern": "Leather Center & Beaded Halo",
        "description": "Smooth wipe-clean espresso center framed by crisp white, slate blue, and bronze beaded rings with a braided black edge.",
        "base_price": "1500.00",
        "is_featured": False,
        "images": [
            ("media_1797923929688_a9851eb4.jpg", "espresso-leather-tritone-table-mat.jpg", "Espresso leather center table mats with beaded tri-tone rim"),
        ],
    },
    {
        "name": "Deep Indigo Spiral Beaded Table Mat",
        "design_pattern": "Ocean Indigo Swirl",
        "description": "Hand-stitched rings of deep indigo, turquoise, and slate blue beads forming a hypnotic spiral pattern bordered in dark braided trim.",
        "base_price": "1500.00",
        "is_featured": False,
        "images": [
            ("media_1797923929698_1fc97bb5.jpg", "deep-indigo-spiral-table-mat.jpg", "Deep indigo spiral beaded table mats"),
        ],
    },
    {
        "name": "Royal Cobalt & Bronze Spiral Table Mat",
        "design_pattern": "Royal Cobalt & Bronze",
        "description": "Vibrant royal blue and turquoise seed beads intertwined with metallic bronze highlights around a warm golden center.",
        "base_price": "1500.00",
        "is_featured": False,
        "images": [
            ("media_1797923929765_0f7166ff.jpg", "royal-cobalt-bronze-table-mat.jpg", "Royal cobalt blue and bronze spiral beaded table mats"),
        ],
    },
    {
        "name": "Monochrome Black & White Ring Table Mat",
        "design_pattern": "Classic Monochrome Rings",
        "description": "Bold graphic contrast featuring crisp white concentric rings against deep black seed beads with a black braided finish.",
        "base_price": "1500.00",
        "is_featured": False,
        "images": [
            ("media_1797923929795_de6e7c45.jpg", "monochrome-black-white-table-mat.jpg", "Monochrome black and white beaded table mats"),
        ],
    },
    {
        "name": "Multicolor Celebration & Gold Center Table Mat",
        "design_pattern": "Heritage Multicolor",
        "description": "A joyful burst of heritage Kenyan colors radiating from a woven antique gold center, framed in white rings and a dark braided edge.",
        "base_price": "1500.00",
        "is_featured": False,
        "images": [
            ("media_1797923929841_11e7c5a3.jpg", "multicolor-gold-center-table-mat.jpg", "Multicolor beaded table mat with antique gold center"),
        ],
    },
]

for p_data in PRODUCTS:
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

    # Replace images on re-run
    product.images.all().delete()
    for idx, (src_name, dst_name, alt_text) in enumerate(p_data["images"]):
        src_path = os.path.join(UPLOAD_DIR, src_name)
        dst_path = os.path.join(MEDIA_PRODUCTS_DIR, dst_name)
        shutil.copy2(src_path, dst_path)
        ProductImage.objects.create(
            product=product,
            image=f"products/{dst_name}",
            alt_text=alt_text,
            is_primary=(idx == 0),
            sort_order=idx,
        )
    print(f"{'Created' if created else 'Updated'}: {product.name} ({len(p_data['images'])} image(s))")

print("Done! Total published real products:", Product.objects.filter(is_published=True, is_demo=False).count())
