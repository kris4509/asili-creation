from rest_framework import permissions, serializers, viewsets
from rest_framework.generics import ListAPIView

from delivery.models import DeliveryRecord, DeliveryZone


class DeliveryZoneSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliveryZone
        fields = ["id", "name", "county", "charge", "notes", "is_active", "sort_order"]


class DeliveryRecordSerializer(serializers.ModelSerializer):
    zone_name = serializers.CharField(source="zone.name", read_only=True)

    class Meta:
        model = DeliveryRecord
        fields = [
            "id",
            "order",
            "zone",
            "zone_name",
            "location_summary",
            "method",
            "charge",
            "agreed_arrangement",
            "expected_date",
            "status",
            "notes",
            "delivered_at",
            "updated_at",
        ]
        read_only_fields = ["id", "order", "updated_at"]


class PublicDeliveryZoneListView(ListAPIView):
    serializer_class = DeliveryZoneSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return DeliveryZone.objects.filter(is_active=True)


class AdminDeliveryZoneViewSet(viewsets.ModelViewSet):
    serializer_class = DeliveryZoneSerializer
    permission_classes = [permissions.IsAdminUser]
    queryset = DeliveryZone.objects.all()
    pagination_class = None
