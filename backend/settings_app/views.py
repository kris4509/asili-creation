from django.conf import settings
from rest_framework import permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from settings_app.models import StoreSettings


class StoreSettingsSerializer(serializers.ModelSerializer):
    mpesa_enabled = serializers.SerializerMethodField()

    class Meta:
        model = StoreSettings
        fields = [
            "business_name",
            "tagline",
            "logo",
            "whatsapp_number",
            "contact_email",
            "contact_phone",
            "physical_address",
            "instagram_url",
            "facebook_url",
            "default_payment_note",
            "returns_policy_summary",
            "mpesa_enabled",
            "updated_at",
        ]
        read_only_fields = ["updated_at", "mpesa_enabled"]

    def get_mpesa_enabled(self, obj):
        return settings.MPESA_ENABLED


class PublicStoreSettingsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        serializer = StoreSettingsSerializer(StoreSettings.get_solo(), context={"request": request})
        return Response(serializer.data)


class AdminStoreSettingsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        serializer = StoreSettingsSerializer(StoreSettings.get_solo(), context={"request": request})
        return Response(serializer.data)

    def patch(self, request):
        obj = StoreSettings.get_solo()
        serializer = StoreSettingsSerializer(obj, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
