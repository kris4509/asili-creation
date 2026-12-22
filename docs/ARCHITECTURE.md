# Asili Creations — Architecture & Requirements

## Brand System
- **Ivory Cream:** `#F6F1E7` (primary background)
- **Natural Sand:** `#C8B49A` (borders, muted surfaces)
- **Champagne Gold:** `#B58A46` (sparing accents, active indicators)
- **Earth Brown:** `#79543C` (secondary buttons, editorial headings)
- **Charcoal:** `#292521` (primary text, dark contrast surfaces)
- **Typography:** Elegant serif (`Cormorant Garamond` / `Playfair Display`) for headings + clean sans-serif (`Inter` / `DM Sans`) for body, UI, and pricing.

## Directory Structure

```text
Asili creations/
├── IMPLEMENTATION_PLAN.md
├── docs/
│   ├── ARCHITECTURE.md
│   └── DATABASE_DESIGN.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── asili_backend/          # settings, urls, wsgi
│   ├── accounts/               # Auth, customer profiles, saved addresses
│   ├── catalog/                # Categories, collections, sizes, products, pricing service
│   ├── cart/                   # Guest & user carts with server-side calculation
│   ├── orders/                 # Orders, immutable items, status history, complaints
│   ├── payments/               # Flexible payments, manual entry, M-Pesa Daraja sandbox
│   ├── delivery/               # Nakuru zones & delivery records
│   ├── analytics/              # Real DB dashboard metrics & reports
│   └── settings_app/           # StoreSettings singleton
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── api/                # Axios client & endpoints
        ├── context/            # Auth & Cart contexts
        ├── components/         # Navbar, Footer, ProductCard, WhatsAppButton, UI
        ├── pages/              # Storefront, Cart, Checkout, Account, TrackOrder
        └── pages/admin/        # Owner dashboard pages
```

## REST API Surface (`/api/`)

| Prefix | Purpose |
|---|---|
| `/api/health/` | Service health check |
| `/api/auth/` | Register, login (JWT), refresh, profile, saved addresses |
| `/api/catalog/` | Public list/detail of categories, collections, sizes, products, bulk tiers |
| `/api/cart/` | Get cart, add/update/remove items, live server-side subtotal & bulk pricing |
| `/api/orders/` | Checkout (guest/auth), customer order history, secure guest tracking |
| `/api/payments/` | M-Pesa STK Push initiation & idempotent callback |
| `/api/delivery/zones/` | Public active local delivery zones (Nakuru) |
| `/api/settings/` | Public store config (business name, logo, WhatsApp number, tagline) |
| `/api/admin/...` | Protected (`IsAdminUser`) CRUD for products, categories, collections, sizes, orders, manual orders, payments, delivery, complaints, customers, settings, analytics & reports |

## Security Controls
- Environment-based secrets (`.env`, never committed).
- JWT authentication with secure password hashing (`Argon2` / `PBKDF2`).
- Explicit `IsAdminUser` checks on every admin endpoint.
- Server-side price, bulk tier, and delivery charge validation.
- Guest order tracking requires **both** `order_reference` and matching `phone` or `email`.
- Idempotent M-Pesa callback processing verifying `CheckoutRequestID` and `ResultCode == 0` before confirming payment.
- Uploaded image validation (type & size checks).
