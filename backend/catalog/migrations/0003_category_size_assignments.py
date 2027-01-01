from decimal import Decimal

from django.db import migrations


TABLE_MAT_SIZE_INCHES = (4, 6, 8, 10, 12, 14)
FRAME_SIZE_INCHES = (16, 18, 20, 22, 24)


def assign_category_sizes(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    ProductCategory = apps.get_model("catalog", "ProductCategory")
    ProductSize = apps.get_model("catalog", "ProductSize")
    database = schema_editor.connection.alias

    sizes_by_inches = {}
    for sort_order, inches in enumerate((*TABLE_MAT_SIZE_INCHES, *FRAME_SIZE_INCHES)):
        size, _ = ProductSize.objects.using(database).update_or_create(
            label=f"{inches} inches",
            defaults={
                "value_inches": Decimal(inches),
                "sort_order": sort_order if inches < 16 else sort_order + 4,
                "is_active": True,
            },
        )
        sizes_by_inches[inches] = size

    category_sizes = {
        "table-mats": [sizes_by_inches[inches] for inches in TABLE_MAT_SIZE_INCHES],
        "beaded-wall-clocks": [sizes_by_inches[inches] for inches in FRAME_SIZE_INCHES],
        "beaded-mirrors": [sizes_by_inches[inches] for inches in FRAME_SIZE_INCHES],
    }

    for slug, sizes in category_sizes.items():
        category = ProductCategory.objects.using(database).filter(slug=slug).first()
        if category:
            category.applicable_sizes.set(sizes)
            for product in Product.objects.using(database).filter(category_id=category.pk):
                product.applicable_sizes.set(sizes)

    legacy_frames = ProductCategory.objects.using(database).filter(slug="beaded-decorative-frames").first()
    if legacy_frames:
        legacy_frames.applicable_sizes.clear()
        legacy_products = Product.objects.using(database).filter(category_id=legacy_frames.pk)
        for product in legacy_products:
            product.applicable_sizes.clear()
        if not legacy_products.exists():
            legacy_frames.is_active = False
            legacy_frames.save(using=database, update_fields=["is_active"])


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0002_frame_sizes"),
    ]

    operations = [
        migrations.RunPython(assign_category_sizes, migrations.RunPython.noop),
    ]
