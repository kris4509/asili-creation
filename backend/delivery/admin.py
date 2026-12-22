from django.contrib import admin
from delivery.models import DeliveryRecord, DeliveryZone

admin.site.register(DeliveryZone)
admin.site.register(DeliveryRecord)
