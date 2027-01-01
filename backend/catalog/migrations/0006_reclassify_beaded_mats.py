from decimal import Decimal

from django.db import migrations


TABLE_MAT_SIZE_PRICES = {
    4: "250.00",
    6: "350.00",
    8: "450.00",
    10: "550.00",
    12: "750.00",
    14: "1000.00",
}

PRODUCT_RENAMES = {
    **{
        f"Asili Beaded Wall Art #{number:02d}": f"Asili Fully Beaded Table Mat #{number:02d}"
        for number in range(1, 10)
    },
    "Combination Beaded Wall Art": "Combination Beaded Table Mat",
    "Maasai Full Beaded Beaded Wall Art": "Maasai Fully Beaded Table Mat",
    "Seamless Beaded Wall Art": "Seamless Beaded Table Mat",
    "Seamless Blue Beaded Wall Art": "Seamless Blue Beaded Table Mat",
}


def reclassify_beaded_mats(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    ProductCategory = apps.get_model("catalog", "ProductCategory")
    ProductSize = apps.get_model("catalog", "ProductSize")
    ProductSizePrice = apps.get_model("catalog", "ProductSizePrice")
    database = schema_editor.connection.alias

    table_mats = ProductCategory.objects.using(database).filter(slug="table-mats").first()
    wall_art = ProductCategory.objects.using(database).filter(slug="wall-art").first()
    if not table_mats or not wall_art:
        return

    sizes = {
        inches: ProductSize.objects.using(database).get(label=f"{inches} inches")
        for inches in TABLE_MAT_SIZE_PRICES
    }

    products = Product.objects.using(database).filter(
        category_id=wall_art.pk,
        name__in=PRODUCT_RENAMES,
    )
    for product in products:
        product.category_id = table_mats.pk
        product.name = PRODUCT_RENAMES[product.name]
        product.description = (
            "Handcrafted beaded table mat with a circular design and braided edge. "
            "Made to order in Nakuru, Kenya."
        )
        product.save(using=database, update_fields=["category", "name", "description"])
        product.applicable_sizes.set(list(sizes.values()))

        for inches, price in TABLE_MAT_SIZE_PRICES.items():
            ProductSizePrice.objects.using(database).update_or_create(
                product_id=product.pk,
                size_id=sizes[inches].pk,
                defaults={"price": Decimal(price)},
            )


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0005_wall_art_sizes"),
    ]

    operations = [
        migrations.RunPython(reclassify_beaded_mats, migrations.RunPython.noop),
    ]
