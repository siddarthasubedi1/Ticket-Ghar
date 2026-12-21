<div align="center">

# 🎫 Ticket Ghar

**One place to book buses, flights, cable cars, paragliding and travel packages in Nepal.**

[![CI](https://github.com/siddarthasubedi1/Ticket-Ghar/actions/workflows/ci.yml/badge.svg)](https://github.com/siddarthasubedi1/Ticket-Ghar/actions/workflows/ci.yml)
![Django](https://img.shields.io/badge/Django-6.1-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/DRF-3.17-A30000)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-ready-4169E1?logo=postgresql&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## Table of contents

- [About](#about)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Running background jobs](#running-background-jobs)
- [API overview](#api-overview)
- [User roles and dashboards](#user-roles-and-dashboards)
- [How booking and payment work](#how-booking-and-payment-work)
- [Testing and linting](#testing-and-linting)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## About

**Ticket Ghar** is a full-stack ticketing marketplace for Nepal. Travellers can search and book
bus seats, flights, cable-car rides, paragliding flights and multi-day travel packages, pay with
**eSewa** or **Khalti**, and get a **QR-code ticket**. Transport and activity companies get their own
dashboard to manage vehicles, trips, capacity, bookings, customers and revenue.

## Features

**For travellers**
- Search buses and flights, pick exact seats on a visual seat grid
- Book cable-car and paragliding time slots, and travel packages with set departures
- Time-limited seat/capacity holds so nobody loses a seat mid-checkout
- Pay online with eSewa or Khalti (sandbox mode for development)
- QR-code tickets, booking history, cancellation with rule-based refunds
- Reviews, destinations catalog, contact form, password reset

**For companies (providers)**
- Invitation-based onboarding with owner / manager / staff memberships
- Manage vehicles (with photos and seat layouts), routes, trips and activity capacity
- Booking list and detail, customer list, revenue and review views
- Company profile with logo, cover image, tagline and amenities

**For the platform team**
- Django admin for approving provider companies, catalog content and gallery images
- Admin area (`/staff`) for the platform admin, with shortcuts into Django Admin
- Ticket verification endpoint for scanning QR codes at boarding

**Engineering**
- JWT auth with refresh-token rotation and blacklist, revoked on password change
- Per-scope API throttling (login, register, password reset, payments, contact)
- Signed eSewa callbacks, server-side payment verification and a reconciliation job
- Production hardening (HTTPS redirect, HSTS, secure cookies) switched on when `DEBUG=False`

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Python, Django 6.1, Django REST Framework, SimpleJWT, django-cors-headers |
| Database | PostgreSQL (SQLite supported for quick local runs) |
| Cache | Redis (optional, falls back to in-memory cache) |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, lucide-react |
| Payments | eSewa ePay v2, Khalti ePayment v2 |
| Serving | Gunicorn, WhiteNoise |
| Tooling | Oxlint, GitHub Actions, Dependabot |

## Project structure

```text
Ticket-Ghar/
├── Backend/                 Django project
│   ├── backend/             settings, root URLs, pagination, error handler
│   ├── accounts/            custom user, JWT auth, roles, password reset
│   ├── providers/           companies, memberships, invitations, onboarding
│   ├── transport/           routes, vehicles, seats, trips (bus & flight)
│   ├── activities/          cable car & paragliding activities, time slots
│   ├── packages/            travel packages, departures, itineraries
│   ├── catalog/             destinations, facilities, airports, reviews, gallery
│   ├── bookings/            bookings, seat holds, tickets, cancellation
│   ├── payments/            eSewa & Khalti gateways, verification, refunds
│   ├── dashboard/           company dashboard API (/company/...)
│   ├── support/             contact messages
│   └── manage.py
├── Frontend/                React + Vite single-page app
│   └── src/
│       ├── pages/           route-level pages (+ pages/company/ dashboard)
│       ├── components/      reusable UI (bus, seats, booking, auth, ...)
│       ├── services/        API client and service wrappers
│       ├── context/         AuthContext
│       └── layouts/         CompanyLayout
├── docs/                    architecture, API, user accounts, deployment, maintainer guide
├── .github/                 CI, issue/PR templates, Dependabot, CODEOWNERS
└── README.md
```

## Getting started

### Prerequisites

- Python 3.12+ (the project is developed on 3.14)
- Node.js 22+ and npm
- PostgreSQL 14+ (or use SQLite for a quick start)
- Git

### 1. Clone

```bash
git clone https://github.com/siddarthasubedi1/Ticket-Ghar.git
cd Ticket-Ghar
```

### 2. Backend

```bash
cd Backend
python -m venv .venv
# macOS/Linux
source .venv/bin/activate
# Windows (PowerShell)
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt

cp .env.example .env          # Windows: copy .env.example .env
# edit .env: set SECRET_KEY and your database details
```

Generate a secret key:

```bash
python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
```

**Quick start with SQLite (no PostgreSQL needed):** put `DB_ENGINE=sqlite` in `.env`.

Set up the database and run the server:

```bash
python manage.py migrate
python manage.py seed_catalog         # facilities + Nepali airports (safe to re-run)
python manage.py createsuperuser      # platform admin
python manage.py runserver            # http://127.0.0.1:8000
```

The Django admin is at <http://127.0.0.1:8000/admin/>. Use it to create provider companies,
vehicles, trips, activities, packages and gallery images.

### 3. Frontend

```bash
cd Frontend
cp .env.example .env          # VITE_API_URL=http://127.0.0.1:8000
npm install
npm run dev                   # http://localhost:5173
```

> The home page hero expects `Frontend/public/images/hero.jpg`. No photos are bundled, so add your
> own licensed image (see `Frontend/public/images/README.txt`).

## Configuration

All backend configuration comes from environment variables in `Backend/.env`
(see [`Backend/.env.example`](Backend/.env.example)). **Never commit your real `.env`.**

| Variable | Purpose | Default |
| --- | --- | --- |
| `SECRET_KEY` | Django secret (50+ chars when `DEBUG=False`) | required |
| `DEBUG` | Debug mode | `False` |
| `ALLOWED_HOSTS` | Comma-separated hostnames | empty |
| `DB_ENGINE` | Set to `sqlite` for SQLite | PostgreSQL |
| `DB_NAME` `DB_USER` `DB_PASSWORD` `DB_HOST` `DB_PORT` | PostgreSQL connection | `TicketGhar`, `postgres`, …, `localhost`, `5432` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `localhost:5173`, `127.0.0.1:5173` |
| `CSRF_TRUSTED_ORIGINS` | Trusted origins for CSRF | empty |
| `FRONTEND_BASE_URL` / `BACKEND_BASE_URL` | Used in emails and payment return URLs | local dev URLs |
| `EMAIL_*`, `DEFAULT_FROM_EMAIL` | SMTP settings (console backend when `DEBUG=True`) | |
| `PAYMENT_SANDBOX` | Use eSewa/Khalti test environments | `True` |
| `ESEWA_PRODUCT_CODE`, `ESEWA_SECRET_KEY` | eSewa credentials | empty |
| `KHALTI_SECRET_KEY` | Khalti credentials | empty |
| `SEAT_HOLD_MINUTES` | How long a seat hold lasts | `10` |
| `MAX_UNPAID_BOOKINGS` | Unpaid bookings allowed per user | `3` |
| `REDIS_URL` | Enables Redis cache | in-memory cache |
| `PRIVATE_MEDIA_ROOT` | Where private provider documents are stored | `Backend/private_media` |

Frontend: `VITE_API_URL` in `Frontend/.env` points to the backend.

## Running background jobs

Two housekeeping commands must run on a schedule in production (cron, systemd timer, or a task runner):

| Command | Schedule | What it does |
| --- | --- | --- |
| `python manage.py release_expired_holds` | every 1–2 min | Expires unpaid bookings whose hold ended and frees seats |
| `python manage.py reconcile_payments` | every few min | Re-verifies unfinished payments with eSewa/Khalti and expires stale holds |

One-off commands: `seed_catalog` (facilities and airports), `create_trip_seats` (backfill seat rows for older trips).

## API overview

Base URL: `http://127.0.0.1:8000`. Auth uses `Authorization: Bearer <access_token>`.
Company-dashboard requests may send `X-Company-Id` to choose the active company.

| Prefix | Purpose |
| --- | --- |
| `/accounts/` | register, login, logout, profile, change/reset password, token refresh |
| `/providers/` | my companies, public companies, invitation validate/accept |
| `/transport/` | bus search, flight search, trip detail |
| `/activities/` | cable car & paragliding list/detail |
| `/packages/` | travel package list/detail |
| `/catalog/` | destinations, destination detail, reviews |
| `/bookings/` | seat map, hold seats/capacity, my bookings, detail, cancel, ticket, QR, verify ticket |
| `/payments/` | initiate, verify, status |
| `/company/` | company dashboard: overview, vehicles, routes, trips, capacity, bookings, customers, revenue, reviews, profile |
| `/support/` | contact form |
| `/admin/` | Django admin |

More detail in [`docs/API.md`](docs/API.md). Account setup for each role: [`docs/USER_ACCOUNTS.md`](docs/USER_ACCOUNTS.md).

## User roles and dashboards

Ticket Ghar has **three kinds of users**. The backend decides the role on every request.

| Role | How the account is created | After login you land on | Dashboard |
| --- | --- | --- | --- |
| **Admin** | `python manage.py createsuperuser` | `/staff` | **Admin area** (verify tickets, shortcuts) + full **Django Admin** at `/admin/` |
| **Company** | Admin adds a company in Django Admin; the owner gets an email invitation | `/company` | **Company dashboard** (vehicles, trips, capacity, bookings, customers, revenue, reviews, profile) |
| **Customer** | Anyone registers at `/register` | `/` (home) | No dashboard; personal pages **My bookings** (`/booking`) and **Profile** (`/profile`) |

Inside a company there are sub-roles: **Owner**, **Manager** and **Staff**. Owner and Manager can change data;
Staff are read-only; Revenue is visible to Owner and Manager only. Companies must be **Approved** before their dashboard works.

> Step-by-step instructions for creating and trying each account are in
> [`docs/USER_ACCOUNTS.md`](docs/USER_ACCOUNTS.md).

### Quick start: try all three users

1. **Admin:** `python manage.py createsuperuser`, then log in at <http://localhost:5173/login>.
2. **Company:** in Django Admin go to *Providers → Service providers → Add*, fill in the company and owner email, tick **Approve the company immediately**, and save. With `DEBUG=True` the invitation email (with the activation link) is printed in the backend terminal. Open the link, set a password, log in.
3. **Customer:** open `/register` and sign up, or log in with an existing customer account.

## How booking and payment work

1. The customer picks a trip (seat-based) or a time slot / departure (capacity-based).
2. `POST /bookings/hold/` or `/bookings/hold-capacity/` creates a **PENDING** booking and holds seats for `SEAT_HOLD_MINUTES`.
3. The customer pays via eSewa or Khalti (`POST /payments/initiate/`).
4. The gateway returns the customer to the frontend; the backend **verifies the payment server-side** and marks the booking **CONFIRMED**.
5. A QR ticket is available at `/bookings/<code>/ticket/`. Unpaid holds become **EXPIRED** and seats are freed.
6. Cancellation applies the company's cancellation rules and records a refund.

Booking states: `PENDING → CONFIRMED | CANCELLED | EXPIRED`.

## Testing and linting

```bash
# Backend
cd Backend
python manage.py test
python manage.py makemigrations --check --dry-run   # fails if a migration is missing

# Frontend
cd Frontend
npm run lint
npm run build
```

CI runs all of the above on every push and pull request.

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for the production checklist (Gunicorn, PostgreSQL,
HTTPS, static files, scheduled jobs, and switching payments out of sandbox).

## Contributing

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md) first. Maintainers: see [`docs/MAINTAINING.md`](docs/MAINTAINING.md).

## Security

Please do **not** open public issues for vulnerabilities. See [`SECURITY.md`](SECURITY.md).

## License

Released under the [MIT License](LICENSE).

---

<div align="center">Made in Nepal 🇳🇵 by <a href="https://github.com/siddarthasubedi1">Siddartha Subedi</a></div>
