from django.db import models


class StoreSettings(models.Model):
    """Singleton store configuration editable from the Admin Dashboard."""

    business_name = models.CharField(max_length=120, default="Asili Creations")
    tagline = models.CharField(max_length=200, default="African Roots. Timeless Elegance.")
    logo = models.ImageField(upload_to="brand/", blank=True, null=True)
    whatsapp_number = models.CharField(
        max_length=32,
        blank=True,
        default="",
        help_text="International format digits without +, e.g. 2547XXXXXXXX",
    )
    contact_email = models.EmailField(blank=True, default="")
    contact_phone = models.CharField(max_length=32, blank=True, default="")
    physical_address = models.CharField(max_length=255, blank=True, default="Nakuru, Kenya")
    instagram_url = models.URLField(blank=True, default="")
    facebook_url = models.URLField(blank=True, default="")
    default_payment_note = models.TextField(
        blank=True,
        default="Payment arrangements (full payment or deposit) are confirmed personally for each order.",
    )
    returns_policy_summary = models.TextField(
        blank=True,
        default="Defects, damaged items, or incorrect orders are resolved via repair, replacement, or refund in line with Kenyan consumer protection requirements.",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Store Settings"
        verbose_name_plural = "Store Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return self.business_name
