from django.contrib.auth import get_user_model
from django.db.models import Count, Sum
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import SavedAddress
from accounts.serializers import (
    RegisterSerializer,
    SavedAddressSerializer,
    UserProfileSerializer,
)

User = get_user_model()


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserProfileSerializer(user).data,
                "tokens": {"refresh": str(refresh), "access": str(refresh.access_token)},
            },
            status=status.HTTP_201_CREATED,
        )


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({"detail": "Logged out."}, status=status.HTTP_200_OK)


class SavedAddressViewSet(viewsets.ModelViewSet):
    serializer_class = SavedAddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return SavedAddress.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        if serializer.validated_data.get("is_default"):
            SavedAddress.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        if serializer.validated_data.get("is_default"):
            SavedAddress.objects.filter(user=self.request.user).update(is_default=False)
        serializer.save()


class AdminCustomerListView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        customers = (
            User.objects.filter(is_staff=False)
            .annotate(
                orders_count=Count("orders"),
                total_purchases=Sum("orders__total_amount"),
            )
            .order_by("-date_joined")
        )
        data = [
            {
                "id": c.id,
                "username": c.username,
                "name": c.get_full_name() or c.username,
                "phone": c.phone,
                "email": c.email,
                "orders_count": c.orders_count or 0,
                "total_purchases": str(c.total_purchases or "0.00"),
                "date_joined": c.date_joined,
            }
            for c in customers
        ]
        return Response(data)
