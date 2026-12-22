from django.db import models
from django.utils.text import slugify


class ProductSize(models.Model):
    label = models.CharField(max_length=40, unique=True)
    value_inches = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "value_inches", "label"]

    def __str__(self):
        return self.label


class ProductCategory(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True, default="")
    image = models.ImageField(upload_to="categories/", blank=True, null=True)
    applicable_sizes = models.ManyToManyField(ProductSize, blank=True, related_name="categories")
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "Product categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class ProductCollection(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True, default="")
    image = models.ImageField(upload_to="collections/", blank=True, null=True)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    description = models.TextField(blank=True, default="")
    category = models.ForeignKey(ProductCategory, on_delete=models.PROTECT, related_name="products")
    collections = models.ManyToManyField(ProductCollection, blank=True, related_name="products")
    design_pattern = models.CharField(max_length=150, blank=True, default="")
    base_price = models.DecimalField(max_digits=12, decimal_places=2)
    applicable_sizes = models.ManyToManyField(ProductSize, blank=True, related_name="products")
    additional_info = models.TextField(blank=True, default="")
    is_featured = models.BooleanField(default=False, db_index=True)
    is_published = models.BooleanField(default=True, db_index=True)
    is_demo = models.BooleanField(
        default=False,
        help_text="Marks clearly labelled demonstration/sample items.",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_featured", "-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="products/")
    alt_text = models.CharField(max_length=200, blank=True, default="")
    is_primary = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_primary", "sort_order", "id"]

    def __str__(self):
        return f"Image for {self.product.name}"


class ProductSizePrice(models.Model):
    """Optional size-specific base price override for a product."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="size_prices")
    size = models.ForeignKey(ProductSize, on_delete=models.CASCADE, related_name="product_prices")
    price = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        unique_together = ("product", "size")

    def __str__(self):
        return f"{self.product.name} ({self.size.label}): KSh {self.price}"


class QuantityPriceTier(models.Model):
    """Automatic bulk pricing tier for a product."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="price_tiers")
    min_quantity = models.PositiveIntegerField()
    max_quantity = models.PositiveIntegerField(null=True, blank=True)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    is_negotiated = models.BooleanField(default=False)

    class Meta:
        ordering = ["min_quantity"]

    def __str__(self):
        upper = f"-{self.max_quantity}" if self.max_quantity else "+"
        if self.is_negotiated:
            return f"{self.product.name} ({self.min_quantity}{upper}): Negotiated"
        return f"{self.product.name} ({self.min_quantity}{upper}): KSh {self.unit_price}"
