from decimal import Decimal

from django.db import migrations


FRAME_SIZE_INCHES = (16, 18, 20, 22, 24)


def set_frame_sizes(apps, schema_editor):
    ProductCategory = apps.get_model("catalog", "ProductCategory")
    ProductSize = apps.get_model("catalog", "ProductSize")
    Product = apps.get_model("catalog", "Product")
    database = schema_editor.connection.alias

    frame_sizes = []
    for index, inches in enumerate(FRAME_SIZE_INCHES, start=10):
        size, _ = ProductSize.objects.using(database).update_or_create(
            label=f"{inches} inches",
            defaults={
                "value_inches": Decimal(inches),
                "sort_order": index,
                "is_active": True,
            },
        )
        frame_sizes.append(size)

    frames = ProductCategory.objects.using(database).filter(slug="beaded-decorative-frames").first()
    if frames:
        frames.applicable_sizes.set(frame_sizes)
        for product in Product.objects.using(database).filter(category_id=frames.pk):
            product.applicable_sizes.set(frame_sizes)


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(set_frame_sizes, migrations.RunPython.noop),
    ]
