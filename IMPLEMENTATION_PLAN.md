# Asili Creations — Master Implementation Plan

**Brand:** Asili Creations  
**Tagline:** African Roots. Timeless Elegance.  
**Model:** Single-vendor handmade beadwork & home décor e-commerce platform (Nakuru, Kenya)  
**Stack:** React + Vite + Tailwind CSS | Django + Django REST Framework | PostgreSQL (SQLite for local dev) | Cloudinary | M-Pesa Daraja (Sandbox-ready)

---

## Current Project Status

- **Active Phase:** Phases 3–10 — Storefront, Cart, Checkout, Admin Dashboard, Payments, Tracking & Deployment Prep (**Complete — Core Platform Ready**)
- **Next Step:** Owner configuration (logo, real product photos/prices, WhatsApp number, Nakuru zone charges, superuser account) and optional live deployment.
- **Workspace State:** Green-field project initialized with Git, `backend/` (Django 5.2 + DRF + venv), and `frontend/` (React 18 + Vite 6 + Tailwind v4).
- **Detected Local Tools:** Node.js `v24.15.0`, npm `11.12.1`, Git `2.51.0.windows.1`, Python `3.13.7` (`C:\Users\ADMIN\AppData\Local\Programs\Python\Python313\python.exe`).

---

## Key Technical Decisions

1. **Modular Django Backend (`backend/`):** Separate Django apps for `accounts`, `catalog`, `cart`, `orders`, `payments`, `delivery`, `settings_app`, and `analytics`.
2. **React + Vite + Tailwind CSS Frontend (`frontend/`):** Single-page application using React Router, Axios, and Recharts (for admin dashboard charts).
3. **Database Compatibility:** Configured via `DATABASE_URL` / environment variables so SQLite works smoothly during local development and PostgreSQL is used in production.
4. **Pricing Integrity:** All prices, bulk tiers, and totals are calculated and validated strictly on the backend. `OrderItem` stores immutable price snapshots.
5. **Authentication:** Session/Token-based (JWT via `djangorestframework-simplejwt`) separating `admin` (`is_staff=True`) and `customer` roles. Guest checkout is first-class; guest order tracking requires both `order_reference` and verification (`phone` or `email`).
6. **Payments:** Flexible payment terms (`full`, `deposit`, `agreed`). M-Pesa Daraja STK Push architecture built for sandbox first, with idempotent callback verification and manual payment recording for the owner.
7. **WhatsApp:** Direct `wa.me` links using a configurable `whatsapp_number` stored in `StoreSettings`. No automated WhatsApp Business API in v1.
8. **Deferred Features (Explicitly Out of Scope for v1):** Multi-vendor marketplace, employee roles, raw-material inventory, automated WhatsApp/email marketing, custom-design configurators, real-time GPS delivery tracking, fleet management, loyalty/coupon engines, international shipping, advanced BI.

---

## Unresolved Configuration Values (Owner Input Needed Before Launch)

- [ ] Official Asili Creations **logo file** (currently using a clean replaceable SVG/text wordmark placeholder)
- [ ] Official **product photography** (sample items will be clearly labelled `[DEMO]`)
- [ ] Business **WhatsApp phone number** (configured via Admin Settings; placeholder used until supplied)
- [ ] Business **contact email, physical address, social links**
- [ ] Actual **product prices** and **quantity-based pricing tiers** (no sample prices will be presented as real)
- [ ] Actual **Nakuru local delivery zones & charges**
- [ ] **M-Pesa Daraja credentials** (Paybill/Till, Consumer Key, Consumer Secret, Passkey, Callback URL) — sandbox only until registered
- [ ] **Cloudinary credentials** (cloud name, API key, API secret) for production media storage
- [ ] **Final returns, refunds, and consumer policy wording** (review for Kenyan consumer protection compliance before launch)

---

## Implementation Phases & Checklist

### Phase 0 — Workspace Inspection & Project Planning
- [x] Inspect workspace directory (`c:\Users\ADMIN\Downloads\Asili creations`)
- [x] Verify installed runtimes (`node`, `npm`, `git`, `py`)
- [x] Confirm absence of existing logo/product image assets
- [x] Create `IMPLEMENTATION_PLAN.md`
- [x] Create `docs/DATABASE_DESIGN.md` with Mermaid ERD and model descriptions
- [x] Create `docs/ARCHITECTURE.md` with API map, frontend structure, security, and unresolved configs

### Phase 1 — Project Setup & Foundation
- [x] Initialise Git repository and `.gitignore`
- [x] Create Django backend (`backend/`), virtual environment, and install dependencies (`django`, `djangorestframework`, `django-cors-headers`, `djangorestframework-simplejwt`, `python-dotenv`, `Pillow`, `psycopg2-binary`)
- [x] Configure `backend/.env.example` and database settings (SQLite dev / PostgreSQL prod)
- [x] Create React + Vite + Tailwind CSS frontend (`frontend/`) with React Router, Axios, Lucide icons, and Recharts
- [x] Configure Asili Creations brand palette & typography in Tailwind
- [x] Verify both frontend and backend start locally and communicate via health-check endpoint

### Phase 2 — Database & Backend Foundation
- [x] Implement models for `accounts`, `catalog`, `cart`, `orders`, `payments`, `delivery`, `settings_app`
- [x] Run initial migrations
- [x] Create Django admin registration & custom management command for seeding clearly-labelled demo data (`seed_demo`)
- [ ] Create initial superuser/admin account (command documented below for owner to set their private password)
- [x] Implement authentication endpoints (register, login, refresh, profile, logout)
- [x] Implement catalog endpoints (categories, collections, sizes, designs, products, bulk price tiers)
- [x] Implement backend pricing calculation service (single source of truth)
- [x] Write and run backend unit tests for models, auth, and pricing logic

### Phase 3 — Brand & Storefront
- [x] Build shared layout: Navbar (with replaceable logo), Footer, WhatsApp floating/CTA button
- [x] Build Homepage (hero, intro, shop by category, featured collections, selected products, craftsmanship story, WhatsApp CTA)
- [x] Build Shop page (search, category/collection/size/price filters, sort by price/newest)
- [x] Build Product Details page (image gallery, size selector, quantity selector, live bulk tier display, add-to-cart, WhatsApp enquiry, related products)
- [x] Build About / Craftsmanship & Contact pages
- [x] Ensure full mobile responsiveness and accessibility

### Phase 4 — Cart & Checkout
- [x] Build Cart backend API (persistent for authenticated users, session/token-based for guests)
- [x] Build Cart page/drawer (update quantity, change size, remove item, bulk pricing indicator, totals)
- [x] Build Checkout page (guest checkout default, optional account link, Nakuru zone selector vs. individual quote, payment preference)
- [x] Implement atomic order creation transaction on backend with immutable `OrderItem` price snapshots
- [x] Build Order Confirmation page with unique order reference and WhatsApp order enquiry link

### Phase 5 — Administrator Dashboard
- [x] Build protected Admin layout & navigation
- [x] Build Dashboard Overview (real DB metrics: orders, in production, awaiting delivery, delivered, recorded sales, outstanding balances)
- [x] Build Product Management CRUD (images, categories, collections, sizes, prices, bulk tiers, publish/unpublish)
- [x] Build Category, Collection, Size & Design Management CRUD
- [x] Build Order Management (list, search, filter by status, detail view, status updates with history, internal notes, manual order creation)
- [x] Build Customer Management list & order history
- [x] Build Production status & estimated completion date updates
- [x] Build Delivery Management (zone charges, agreed arrangements, dates, status, notes)
- [x] Build Complaints / Returns / Refunds & Quality Inspection recording
- [x] Build Basic Reports (sales by date range, orders by status, best-selling products, revenue by category, outstanding balances)
- [x] Build Store Settings page (business name, logo, WhatsApp number, contact info, Nakuru delivery zones, sizes, defaults)

### Phase 6 — Payments
- [x] Implement flexible payment records (multiple payments per order, automatic balance calculation)
- [x] Implement manual payment recording in Admin Dashboard
- [x] Implement M-Pesa Daraja STK Push service (sandbox-ready, env-configured)
- [x] Implement idempotent M-Pesa callback endpoint with transaction verification & duplicate prevention
- [x] Keep live M-Pesa toggleable (`MPESA_ENABLED=False` default until credentials exist)

### Phase 7 — Customer Order Tracking
- [x] Build optional Customer Account area (profile, saved addresses, order history, order details, payment history, balances)
- [x] Build secure Guest Order Tracking page (requires order reference + phone or email verification)
- [x] Display production estimates and delivery status to customers

### Phase 8 — Testing & Quality Assurance
- [x] Run backend test suite covering auth, authorization, pricing, cart, checkout, idempotent callbacks, balances, order status history
- [x] Verify frontend build (`npm run build`) with zero errors
- [x] Verify mobile responsiveness, empty/loading/error states, and WhatsApp links
- [x] Security audit (CSRF/CORS, server-side pricing, file upload validation, no secrets committed)

### Phase 9 — Deployment Preparation
- [x] Production Django settings (DEBUG=False, ALLOWED_HOSTS, WhiteNoise, PostgreSQL, Cloudinary, HTTPS headers)
- [x] Add `render.yaml` / `Procfile` and build scripts
- [x] Add SEO essentials (`sitemap.xml`, `robots.txt`, meta tags, Open Graph)
- [x] Prepare `.env.example` and deployment guide

### Phase 10 — Final Demonstration & Handover
- [x] Complete `README.md` with installation, DB setup, admin setup, API overview, testing summary, and deployment instructions
- [x] Document known limitations and future improvement recommendations

---

## Known Issues

- None yet (Phase 0 complete).
