# Asili Creations — E-Commerce Platform

**Tagline:** African Roots. Timeless Elegance.  
A single-vendor handmade beadwork and home décor e-commerce platform built for **Asili Creations** (Nakuru, Kenya).

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS v4, React Router, Axios, Lucide React, Recharts
- **Backend:** Python 3.13, Django 5.2, Django REST Framework, SimpleJWT
- **Database:** SQLite for local development, PostgreSQL via `DATABASE_URL` in production
- **Payments:** Flexible payment arrangements + manual payment recording + sandbox-ready M-Pesa Daraja STK Push (idempotent callback)
- **Messaging:** Direct `wa.me` WhatsApp links using a configurable business number in Admin Settings

## Local Setup

### 1. Backend (`backend/`)
```powershell
cd backend
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py seed_demo      # optional: clearly labelled [DEMO] sample items
.\venv\Scripts\python.exe manage.py createsuperuser # create your private owner login
.\venv\Scripts\python.exe manage.py runserver
```
Backend runs at `http://127.0.0.1:8000` (health check: `/api/health/`).

### 2. Frontend (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
```
Storefront runs at `http://localhost:5173`. Admin dashboard is at `http://localhost:5173/admin`.

## Environment Variables
Copy `backend/.env.example` to `backend/.env` and configure:
- `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, `DJANGO_ALLOWED_HOSTS`
- `DATABASE_URL` (PostgreSQL connection string for production)
- `CORS_ALLOWED_ORIGINS` & `FRONTEND_URL`
- `CLOUDINARY_*` (optional locally; recommended for production media)
- `MPESA_ENABLED=False` (keep disabled until Daraja credentials are registered)

## Running Tests
From `backend/`:
```powershell
.\venv\Scripts\python.exe manage.py test tests
```

## Before Public Launch (Checklist)
1. Replace the `[DEMO]` sample listings and placeholder images with real product photography and actual prices/bulk tiers.
2. Configure your real WhatsApp number, contact email, phone, and Nakuru delivery zone charges in `/admin` → **Settings**.
3. Upload your official logo in Admin Settings (or Django admin `/django-admin/`).
4. Review the returns/refund policy summary for compliance with Kenyan consumer protection requirements.
5. Enable M-Pesa only after verifying valid Daraja sandbox/production credentials and HTTPS callback URL.

## Project Docs
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- [docs/DATABASE_DESIGN.md](./docs/DATABASE_DESIGN.md)
