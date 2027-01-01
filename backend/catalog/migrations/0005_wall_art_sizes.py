from django.db import migrations


TABLE_MAT_SIZE_INCHES = (4, 6, 8, 10, 12, 14)


def set_wall_art_sizes(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    ProductCategory = apps.get_model("catalog", "ProductCategory")
    ProductSize = apps.get_model("catalog", "ProductSize")
    database = schema_editor.connection.alias

    sizes = [
        ProductSize.objects.using(database).get(label=f"{inches} inches")
        for inches in TABLE_MAT_SIZE_INCHES
    ]
    category = ProductCategory.objects.using(database).filter(slug="wall-art").first()
    if category:
        category.applicable_sizes.set(sizes)
        for product in Product.objects.using(database).filter(category_id=category.pk):
            product.applicable_sizes.set(sizes)


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0004_existing_size_prices"),
    ]

    operations = [
        migrations.RunPython(set_wall_art_sizes, migrations.RunPython.noop),
    ]
