from django.db import models


class DeliveryZone(models.Model):
    name = models.CharField(max_length=120)
    county = models.CharField(max_length=100, default="Nakuru")
    charge = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        unique_together = ("name", "county")

    def __str__(self):
        return f"{self.name}, {self.county} (KSh {self.charge})"


class DeliveryRecord(models.Model):
    METHOD_CHOICES = [
        ("asili_delivery", "Delivery by Asili Creations"),
        ("individual_quote", "Individual Delivery Arrangement"),
        ("pickup", "Collection / Pickup"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("arranged", "Arranged"),
        ("out_for_delivery", "Out for Delivery"),
        ("delivered", "Delivered"),
    ]

    order = models.OneToOneField("orders.Order", on_delete=models.CASCADE, related_name="delivery_record")
    zone = models.ForeignKey(DeliveryZone, on_delete=models.SET_NULL, null=True, blank=True, related_name="deliveries")
    location_summary = models.CharField(max_length=255)
    method = models.CharField(max_length=32, choices=METHOD_CHOICES, default="asili_delivery")
    charge = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    agreed_arrangement = models.TextField(blank=True, default="")
    expected_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default="pending")
    notes = models.TextField(blank=True, default="")
    delivered_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Delivery for {self.order.order_reference} — {self.get_status_display()}"
