from datetime import timedelta
from decimal import Decimal
import re

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from catalog.models import Product, ProductCategory, ProductSize, ProductSizePrice, QuantityPriceTier
from catalog.services import calculate_item_pricing
from orders.models import Order, OrderRecoveryCode
from payments.models import Payment

User = get_user_model()


class AsiliCoreAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser("owner", "owner@example.com", "StrongPass123!")
        self.customer = User.objects.create_user("alice", "alice@example.com", "StrongPass123!", phone="0712345678")

        self.size_8, _ = ProductSize.objects.get_or_create(
            label="8 inches",
            defaults={"value_inches": Decimal("8")},
        )
        self.cat = ProductCategory.objects.create(name="Table Mats")
        self.cat.applicable_sizes.add(self.size_8)

        self.product = Product.objects.create(
            name="Test Beaded Mat",
            category=self.cat,
            base_price=Decimal("500.00"),
            is_published=True,
        )
        self.product.applicable_sizes.add(self.size_8)
        QuantityPriceTier.objects.create(product=self.product, min_quantity=1, max_quantity=4, unit_price=Decimal("500.00"))
        QuantityPriceTier.objects.create(product=self.product, min_quantity=5, max_quantity=9, unit_price=Decimal("450.00"))
        QuantityPriceTier.objects.create(product=self.product, min_quantity=10, max_quantity=19, unit_price=Decimal("400.00"))
        QuantityPriceTier.objects.create(product=self.product, min_quantity=20, max_quantity=None, is_negotiated=True)

    def test_bulk_pricing_engine(self):
        p1 = calculate_item_pricing(self.product, 2, self.size_8)
        self.assertEqual(p1["unit_price"], Decimal("500.00"))
        self.assertEqual(p1["line_total"], Decimal("1000.00"))

        p5 = calculate_item_pricing(self.product, 6, self.size_8)
        self.assertEqual(p5["unit_price"], Decimal("450.00"))
        self.assertTrue(p5["bulk_discount_applied"])

        p20 = calculate_item_pricing(self.product, 25, self.size_8)
        self.assertTrue(p20["is_negotiated"])
        self.assertIsNone(p20["unit_price"])

    def test_size_price_override_takes_priority_over_quantity_tiers(self):
        ProductSizePrice.objects.create(product=self.product, size=self.size_8, price=Decimal("650.00"))

        pricing = calculate_item_pricing(self.product, 2, self.size_8)

        self.assertEqual(pricing["base_unit_price"], Decimal("650.00"))
        self.assertEqual(pricing["unit_price"], Decimal("650.00"))
        self.assertEqual(pricing["line_total"], Decimal("1300.00"))

    def test_product_list_includes_size_specific_prices(self):
        ProductSizePrice.objects.create(product=self.product, size=self.size_8, price=Decimal("650.00"))

        response = self.client.get("/api/catalog/products/")

        self.assertEqual(response.status_code, 200)
        listed_product = next(item for item in response.data["results"] if item["id"] == self.product.id)
        self.assertEqual(len(listed_product["size_prices"]), 1)
        self.assertEqual(listed_product["size_prices"][0]["size"], self.size_8.id)
        self.assertEqual(listed_product["size_prices"][0]["size_label"], "8 inches")
        self.assertEqual(listed_product["size_prices"][0]["price"], "650.00")

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        EMAIL_HOST="smtp.gmail.com",
        EMAIL_HOST_USER="shop@example.com",
        EMAIL_HOST_PASSWORD="test-app-password",
        DEFAULT_FROM_EMAIL="Asili Creations <shop@example.com>",
    )
    def test_checkout_emails_order_reference_when_email_is_provided(self):
        cart_res = self.client.post(
            "/api/cart/items/",
            {"product_id": self.product.id, "size_id": self.size_8.id, "quantity": 1},
            format="json",
        )
        checkout_data = {
            "customer_name": "Email Customer",
            "customer_phone": "0700111222",
            "customer_email": "buyer@example.com",
            "county": "Nakuru",
            "town": "Nakuru",
        }
        invalid_checkout_data = {**checkout_data, "customer_email": "not-an-email"}
        invalid_checkout_res = self.client.post(
            "/api/orders/checkout/",
            invalid_checkout_data,
            format="json",
            HTTP_X_CART_TOKEN=cart_res.data["cart_token"],
        )
        self.assertEqual(invalid_checkout_res.status_code, 400)

        checkout_res = self.client.post(
            "/api/orders/checkout/",
            checkout_data,
            format="json",
            HTTP_X_CART_TOKEN=cart_res.data["cart_token"],
        )

        self.assertEqual(checkout_res.status_code, 201)
        self.assertTrue(checkout_res.data["email_notification"]["sent"])
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn(checkout_res.data["order_reference"], mail.outbox[0].body)
        self.assertIn("/track-order?ref=", mail.outbox[0].body)

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        EMAIL_HOST="smtp.gmail.com",
        EMAIL_HOST_USER="shop@example.com",
        EMAIL_HOST_PASSWORD="test-app-password",
        DEFAULT_FROM_EMAIL="Asili Creations <shop@example.com>",
    )
    def test_email_recovery_code_returns_matching_order_references(self):
        order = Order.objects.create(
            customer_name="Email Customer",
            customer_phone="0700111222",
            customer_email="buyer@example.com",
            county="Nakuru",
            town="Nakuru",
        )

        unknown_email_res = self.client.post(
            "/api/orders/recover/request/",
            {"email": "unknown@example.com"},
            format="json",
        )
        request_res = self.client.post(
            "/api/orders/recover/request/",
            {"email": "buyer@example.com"},
            format="json",
        )
        self.assertEqual(request_res.status_code, 202)
        self.assertEqual(unknown_email_res.data, request_res.data)
        self.assertEqual(len(mail.outbox), 1)
        code = re.search(r"\b\d{6}\b", mail.outbox[0].body).group()

        invalid_code = "000000" if code != "000000" else "000001"
        invalid_res = self.client.post(
            "/api/orders/recover/verify/",
            {"email": "buyer@example.com", "code": invalid_code},
            format="json",
        )
        self.assertEqual(invalid_res.status_code, 400)

        verify_res = self.client.post(
            "/api/orders/recover/verify/",
            {"email": "buyer@example.com", "code": code},
            format="json",
        )

        self.assertEqual(verify_res.status_code, 200)
        self.assertEqual(
            [item["order_reference"] for item in verify_res.data["orders"]],
            [order.order_reference],
        )

    @override_settings(
        EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
        EMAIL_HOST="smtp.gmail.com",
        EMAIL_HOST_USER="shop@example.com",
        EMAIL_HOST_PASSWORD="test-app-password",
        DEFAULT_FROM_EMAIL="Asili Creations <shop@example.com>",
    )
    def test_expired_email_recovery_code_is_rejected(self):
        Order.objects.create(
            customer_name="Email Customer",
            customer_phone="0700111222",
            customer_email="buyer@example.com",
            county="Nakuru",
            town="Nakuru",
        )
        request_res = self.client.post(
            "/api/orders/recover/request/",
            {"email": "buyer@example.com"},
            format="json",
        )
        self.assertEqual(request_res.status_code, 202)
        code = re.search(r"\b\d{6}\b", mail.outbox[0].body).group()
        recovery = OrderRecoveryCode.objects.get(email="buyer@example.com")
        recovery.expires_at = timezone.now() - timedelta(seconds=1)
        recovery.save(update_fields=["expires_at"])

        verify_res = self.client.post(
            "/api/orders/recover/verify/",
            {"email": "buyer@example.com", "code": code},
            format="json",
        )

        self.assertEqual(verify_res.status_code, 400)

    def test_guest_cart_checkout_and_price_snapshot(self):
        # Add 5 items as guest (ignores any spoofed price)
        res = self.client.post(
            "/api/cart/items/",
            {"product_id": self.product.id, "size_id": self.size_8.id, "quantity": 5, "unit_price": "1.00"},
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        cart_token = res.data["cart_token"]
        self.assertEqual(res.data["subtotal"], "2250.00")

        # Checkout as guest
        order_res = self.client.post(
            "/api/orders/checkout/",
            {
                "customer_name": "Jane Guest",
                "customer_phone": "0700111222",
                "county": "Nakuru",
                "town": "Nakuru",
            },
            format="json",
            HTTP_X_CART_TOKEN=cart_token,
        )
        self.assertEqual(order_res.status_code, 201)
        order_ref = order_res.data["order_reference"]
        self.assertEqual(order_res.data["total_amount"], "2250.00")

        # Future product price change must NOT alter historical order snapshot
        self.product.base_price = Decimal("999.00")
        self.product.save()
        order = Order.objects.get(order_reference=order_ref)
        self.assertEqual(order.items.first().unit_price, Decimal("450.00"))

        # Guest tracking fails without matching phone/email
        bad = self.client.post("/api/orders/track/", {"order_reference": order_ref, "verification": "wrong"}, format="json")
        self.assertEqual(bad.status_code, 404)

        # Guest tracking succeeds with matching phone
        good = self.client.post("/api/orders/track/", {"order_reference": order_ref, "verification": "0700111222"}, format="json")
        self.assertEqual(good.status_code, 200)
        self.assertEqual(good.data["outstanding_balance"], "2250.00")

    def test_admin_routes_protected(self):
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 401)
        self.client.force_authenticate(user=self.customer)
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 403)
        self.client.force_authenticate(user=self.admin)
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 200)

    def test_mpesa_callback_idempotency(self):
        order = Order.objects.create(
            customer_name="Pay Test",
            customer_phone="0711222333",
            county="Nakuru",
            town="Nakuru",
            subtotal=Decimal("1000.00"),
            total_amount=Decimal("1000.00"),
            status="payment_in_progress",
        )
        Payment.objects.create(
            order=order,
            amount=Decimal("1000.00"),
            method="mpesa",
            status="pending",
            checkout_request_id="ws_CO_TEST123",
        )
        callback_payload = {
            "Body": {
                "stkCallback": {
                    "CheckoutRequestID": "ws_CO_TEST123",
                    "ResultCode": 0,
                    "CallbackMetadata": {
                        "Item": [{"Name": "MpesaReceiptNumber", "Value": "ABC123XYZ"}]
                    },
                }
            }
        }
        r1 = self.client.post("/api/payments/mpesa/callback/", callback_payload, format="json")
        self.assertEqual(r1.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.amount_paid, Decimal("1000.00"))
        self.assertEqual(order.outstanding_balance, Decimal("0.00"))
        self.assertEqual(order.status, "confirmed")

        # Replay identical callback -> must stay idempotent
        r2 = self.client.post("/api/payments/mpesa/callback/", callback_payload, format="json")
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(order.payments.count(), 1)
