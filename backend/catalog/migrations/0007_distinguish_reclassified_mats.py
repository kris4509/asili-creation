from django.db import migrations


PRODUCT_NAMES_BY_SLUG = {
    f"asili-beaded-wall-art-{number:02d}": f"Asili Fully Beaded Table Mat #{number:02d}"
    for number in range(1, 10)
}
PRODUCT_NAMES_BY_SLUG.update(
    {
        "combination-beaded-wall-art": "Combination Beaded Table Mat",
        "maasai-full-beaded-beaded-wall-art": "Maasai Fully Beaded Table Mat",
        "seamless-beaded-wall-art": "Seamless Beaded Table Mat",
        "seamless-blue-beaded-wall-art": "Seamless Blue Beaded Table Mat",
    }
)


def rename_reclassified_mats(apps, schema_editor):
    Product = apps.get_model("catalog", "Product")
    ProductImage = apps.get_model("catalog", "ProductImage")
    database = schema_editor.connection.alias

    for slug, name in PRODUCT_NAMES_BY_SLUG.items():
        product = Product.objects.using(database).filter(slug=slug).first()
        if not product:
            continue
        product.name = name
        product.save(using=database, update_fields=["name"])
        ProductImage.objects.using(database).filter(product_id=product.pk).update(alt_text=name)


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0006_reclassify_beaded_mats"),
    ]

    operations = [
        migrations.RunPython(rename_reclassified_mats, migrations.RunPython.noop),
    ]
