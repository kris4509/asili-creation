from decimal import Decimal

from django.db import migrations


CATEGORY_SIZE_PRICES = {
    "table-mats": {
        4: "250.00",
        6: "350.00",
        8: "450.00",
        10: "550.00",
        12: "750.00",
        14: "1000.00",
    },
    "beaded-wall-clocks": {
        16: "1600.00",
        18: "1800.00",
        20: "2200.00",
        22: "2400.00",
        24: "2600.00",
    },
    "beaded-mirrors": {
        16: "1600.00",
        18: "1800.00",
        20: "2200.00",
        22: "2400.00",
        24: "2600.00",
    },
}


def set_existing_product_size_prices(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    ProductCategory = apps.get_model("catalog", "ProductCategory")
    ProductSize = apps.get_model("catalog", "ProductSize")
    ProductSizePrice = apps.get_model("catalog", "ProductSizePrice")
    database = schema_editor.connection.alias

    for category_slug, prices in CATEGORY_SIZE_PRICES.items():
        category = ProductCategory.objects.using(database).filter(slug=category_slug).first()
        if not category:
            continue

        products = Product.objects.using(database).filter(category_id=category.pk)
        for inches, price in prices.items():
            size = ProductSize.objects.using(database).get(label=f"{inches} inches")
            for product in products:
                ProductSizePrice.objects.using(database).update_or_create(
                    product_id=product.pk,
                    size_id=size.pk,
                    defaults={"price": Decimal(price)},
                )


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0003_category_size_assignments"),
    ]

    operations = [
        migrations.RunPython(set_existing_product_size_prices, migrations.RunPython.noop),
    ]
