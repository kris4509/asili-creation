# Asili Creations — Database Design

The database is designed as a normalized relational schema compatible with **PostgreSQL** (production) and **SQLite** (local development). All monetary values use `DecimalField(max_digits=12, decimal_places=2)`.

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| CustomerProfile : has
    User ||--o{ SavedAddress : owns
    User ||--o{ Order : places
    User ||--o{ Cart : owns

    ProductCategory ||--o{ Product : categorizes
    ProductCategory }o--o{ ProductSize : allows
    ProductCollection }o--o{ Product : groups

    Product ||--o{ ProductImage : has
    Product ||--o{ ProductSizePrice : prices
    ProductSize ||--o{ ProductSizePrice : configures
    Product ||--o{ QuantityPriceTier : tiers

    Cart ||--o{ CartItem : contains
    Product ||--o{ CartItem : references
    ProductSize ||--o{ CartItem : selects

    Order ||--o{ OrderItem : contains
    Product ||--o{ OrderItem : references
    Order ||--o{ Payment : tracks
    Order ||--o| DeliveryRecord : has
    Order ||--o{ OrderStatusHistory : logs
    Order ||--o{ OrderComplaint : records
    DeliveryZone ||--o{ DeliveryRecord : applies
```

## Main Models & Purpose

### `accounts`
- **`User`** (custom `AbstractUser`): Stores authentication credentials, `email`, `phone`, `is_staff` (admin vs. customer), and timestamps.
- **`CustomerProfile`**: Optional extended profile for registered customers (default county/town, notes).
- **`SavedAddress`**: Reusable delivery addresses for registered customers (county, town, estate/area, delivery instructions).

### `catalog`
- **`ProductCategory`**: Main product types (e.g., *Table Mats*, *Beaded Decorative Frames*). Supports `name`, `slug`, `description`, `image`, `is_active`, and `applicable_sizes` (M2M to `ProductSize`).
- **`ProductCollection`**: Curated thematic groupings manageable by the owner (no hardcoded collection names).
- **`ProductSize`**: Configurable sizes (e.g., `4"`, `6"`, `8"`, `10"`, `12"`, `14"` for mats; `16"`, `18"`, `20"`, `22"` for frames) with `label`, `value_inches`, `sort_order`, and `is_active`.
- **`Product`**: Core catalogue item (`name`, `slug`, `description`, `category`, `collections`, `design_pattern`, `base_price`, `additional_info`, `is_featured`, `is_published`, `is_demo`).
- **`ProductImage`**: Multiple ordered photographs per product with `alt_text` and `is_primary`.
- **`ProductSizePrice`**: Optional per-size price override for a specific product. Falls back to `Product.base_price` when omitted.
- **`QuantityPriceTier`**: Automatic bulk pricing rules per product (or category default) with `min_quantity`, `max_quantity` (nullable for open-ended), `unit_price` (nullable when `is_negotiated=True`), and `is_negotiated`.

### `cart`
- **`Cart`**: Persistent cart linked to an authenticated `User` or a guest `cart_token` UUID.
- **`CartItem`**: References `Product`, selected `ProductSize`, and `quantity`. Prices are **never** stored as trusted values in the cart; they are calculated dynamically by the backend pricing service.

### `orders`
- **`Order`**: Unique `order_reference` (e.g., `AC-2026-0001`), optional `user`, guest customer details (`customer_name`, `customer_phone`, `customer_email`), delivery destination fields, `payment_arrangement` (`full`, `deposit`, `agreed`), `deposit_required`, `subtotal`, `delivery_fee`, `total_amount`, `status`, `production_estimated_completion`, `quality_checked`, `quality_notes`, `internal_notes`, `source` (`web` or `manual`).
- **`OrderItem`**: **Immutable snapshot** of `product_name`, `size_label`, `quantity`, `unit_price`, `line_total`, and `is_negotiated` at order time. Future product price edits never alter historical orders.
- **`OrderStatusHistory`**: Audit trail recording `from_status`, `to_status`, `note`, `changed_by`, and `created_at`.
- **`OrderComplaint`**: Returns, defects, and refund tracking (`reason`, `details`, `resolution`, `refund_amount`, `refund_status`, `resolved_at`).

### `payments`
- **`Payment`**: Multiple payment records allowed per order. Tracks `amount`, `method` (`mpesa`, `cash`, `bank`, `other`), `status` (`pending`, `confirmed`, `failed`, `refunded`), `transaction_reference` (unique when present to guarantee idempotency), `checkout_request_id` (M-Pesa STK Push), `raw_callback_payload`, `paid_at`, and `recorded_by`.

### `delivery`
- **`DeliveryZone`**: Configurable local delivery zones (starting with Nakuru areas) with `name`, `county`, `charge`, and `is_active`.
- **`DeliveryRecord`**: Linked 1:1 to `Order` (`zone`, `location_summary`, `method`, `charge`, `agreed_arrangement`, `expected_date`, `status`, `notes`, `delivered_at`).

### `settings_app`
- **`StoreSettings`** (singleton record): `business_name`, `tagline`, `logo`, `whatsapp_number`, `contact_email`, `contact_phone`, `physical_address`, `mpesa_enabled`, `default_payment_note`, `returns_policy_summary`.

## Key Integrity Rules
1. All order creation and payment confirmation operations run inside `transaction.atomic()`.
2. `Payment.transaction_reference` and `Payment.checkout_request_id` prevent duplicate payment records and ensure idempotent M-Pesa callbacks.
3. Financial records (`Order`, `OrderItem`, `Payment`) are never hard-deleted via the API.
4. Indexes are placed on `Order.order_reference`, `Order.status`, `Order.customer_phone`, `Product.slug`, `Product.is_published`, and `Payment.checkout_request_id`.
