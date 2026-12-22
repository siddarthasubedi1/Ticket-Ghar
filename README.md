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
# 🎫 Ticket Ghar

A full-stack ticket booking marketplace for Nepal: buses, flights, cable cars, paragliding and travel packages.

## Contents
1. [Features](#1-features)
2. [Tech stack](#2-tech-stack)
3. [Project structure](#3-project-structure)
4. [Prerequisites](#4-prerequisites)
5. [Setup](#5-setup)
6. [Environment variables](#6-environment-variables)
7. [Running the project](#7-running-the-project)
8. [Adding data](#8-adding-data)
9. [Company requests and admin approval](#9-company-requests-and-admin-approval)
10. [Booking and payment](#10-booking-and-payment)
11. [API overview](#11-api-overview)
12. [Development workflow](#12-development-workflow)
13. [Your own Git repository](#13-your-own-git-repository)
14. [Troubleshooting](#14-troubleshooting)
15. [Before going live](#15-before-going-live)

## 1. Features
**Travellers:** search and book, choose seats, filter Free / Selected / Taken seats, view company and service details with photos, pay with eSewa, Khalti or cash, get QR tickets, cancel by refund rules, leave reviews.

**Companies:** dashboard for vehicles, trips, seat blocking, bookings, customers, revenue, photos and profile. New services, return trips and route changes are sent to the admin as requests.

**Admin:** manages companies and content, approves requests, records cash received.

## 2. Tech stack
| Layer | Tools |
|---|---|
| Backend | Python, Django 6.1, Django REST Framework, SimpleJWT |
| Database | PostgreSQL (SQLite for quick local runs) |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4 |
| Payments | eSewa, Khalti, cash |
| Optional | Redis cache |

## 3. Project structure
```text
ticket-ghar/
├── Backend/
│   ├── backend/      settings and root URLs
│   ├── accounts/     users, login, password reset
│   ├── providers/    companies, invitations, change requests
│   ├── transport/    routes, vehicles, seats, trips, return trips
│   ├── activities/   cable car and paragliding
│   ├── packages/     travel packages and departures
│   ├── catalog/      destinations, airports, facilities, reviews, gallery
│   ├── bookings/     holds, bookings, tickets, cancellation
│   ├── payments/     gateways, cash, refunds
│   ├── dashboard/    company API and approvals (approvals.py)
│   ├── support/      contact messages
│   └── manage.py
├── Frontend/src/     pages, components, layouts, services, hooks, context
└── docs/             API, architecture, user accounts, maintaining
```

## 4. Prerequisites
- Python 3.12 or newer
- Node.js 22.12 or newer, with npm
- PostgreSQL 14 or newer (not needed if you use SQLite)
- Git

## 5. Setup
```bash
git clone https://github.com/siddarthasubedi1/Ticket-Ghar.git
cd Ticket-Ghar
```

### Backend
```bash
cd Backend
python -m venv env
# Windows PowerShell
env\Scripts\Activate.ps1
# macOS / Linux
source env/bin/activate

pip install -r requirements.txt
```
Create `Backend/.env` (see section 6). For PostgreSQL, first create the database:
```sql
CREATE DATABASE "TicketGhar";
```
Then:
```bash
python manage.py migrate
python manage.py seed_catalog       # facilities and airports
python manage.py createsuperuser    # admin account
```

### Frontend
```bash
cd Frontend
npm install
```
Create `Frontend/.env`:
```env
VITE_API_URL=http://127.0.0.1:8000
```

## 6. Environment variables
A minimal `Backend/.env` for local development:
```env
SECRET_KEY=replace-with-a-long-random-value
DEBUG=True
ALLOWED_HOSTS=127.0.0.1,localhost

DB_NAME=TicketGhar
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432
# Or use SQLite instead:
# DB_ENGINE=sqlite

PAYMENT_SANDBOX=True
ESEWA_PRODUCT_CODE=
ESEWA_SECRET_KEY=
KHALTI_SECRET_KEY=
```
Generate a secret key:
```bash
python -c "from django.core.management.utils import get_random_secret_key as k; print(k())"
```
| Optional variable | Purpose | Default |
|---|---|---|
| `FRONTEND_BASE_URL`, `BACKEND_BASE_URL` | Links in emails and payment returns | local URLs |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `DEFAULT_FROM_EMAIL` | Sending email | console in development |
| `SEAT_HOLD_MINUTES` | Seat hold length | 10 |
| `MAX_UNPAID_BOOKINGS` | Unpaid bookings per user | 3 |
| `INVITATION_TTL_HOURS` | Invitation lifetime | 72 |
| `REDIS_URL` | Redis cache | in memory |
| `MAX_UPLOAD_MB` | Upload limit setting | 5 |

**Never commit `.env`.**

## 7. Running the project
Use two terminals.

| Terminal | Command | URL |
|---|---|---|
| `Backend` (environment active) | `python manage.py runserver` | http://127.0.0.1:8000 |
| `Frontend` | `npm run dev` | http://localhost:5173 |

Django admin: http://127.0.0.1:8000/admin/

### User roles
| Role | Created by | Lands on |
|---|---|---|
| Admin | `createsuperuser` | `/staff`, plus `/admin/` |
| Company | Admin adds a service provider; owner gets an invitation | `/company` |
| Customer | Registers at `/register` | `/` |

Company members are Owner, Manager or Staff. Staff are read-only. A company must be **Approved**.

To set a company password: **Admin → Users → open the owner → Set password**. In development, invitation links print in the backend terminal.

## 8. Adding data
| Service | Order |
|---|---|
| Bus / flight | Route → Vehicle → **Generate seats** → Trip (flights add Flight detail) |
| Cable car / paragliding | Activity → Time slots → Photos |
| Package | Package → Itinerary → Departures → Photos |
| Home page slides | Destination → tick **Is featured** → add a cover photo |
| Refunds | Cancellation rule per company (none means 0% refund) |

- Vehicles added in admin need the **Generate seats** action before trips are created. Vehicles approved from a company request get seats automatically.
- Use dates in the future.
- Use only photos you own or have permission to use.

## 9. Company requests and admin approval
| Company wants to | Where |
|---|---|
| Add a vehicle | Vehicles → Add vehicle |
| Add a route or trip | Trips → New trip (return time is optional) |
| Add a return for a trip | Trips → Add return |
| Change a trip's route | Trips → Change route |
| Add activities, slots, packages, departures | Requests |

The admin reviews these under **Providers → Change requests**, then chooses **Approve and create** or **Reject**. A pending count shows in the admin header.

- Approve a new route before the company requests a trip on it.
- A trip with held or booked seats cannot change route.
- A route change removes old boarding and dropping points; add new ones in admin.
- Photo uploads and most edits to existing items do not need approval.

## 10. Booking and payment
1. The customer selects seats, a time slot or a departure.
2. A **Pending** booking holds it for `SEAT_HOLD_MINUTES`.
3. **eSewa / Khalti:** confirmed after the server verifies payment.
4. **Cash:** confirmed immediately. When money arrives, the admin uses **Payments → Mark cash received**. A customer may have 3 unpaid cash bookings.
5. A confirmed booking gets a QR ticket.

States: `PENDING → CONFIRMED | CANCELLED | EXPIRED`

Scheduled jobs for production:

| Command | How often |
|---|---|
| `python manage.py release_expired_holds` | every 1–2 minutes |
| `python manage.py reconcile_payments` | every few minutes |

## 11. API overview
Authentication: `Authorization: Bearer <access_token>`

| Prefix | Purpose |
|---|---|
| `/accounts/` | register, login, profile, passwords |
| `/providers/` | companies and invitations |
| `/transport/`, `/activities/`, `/packages/` | search and details |
| `/catalog/` | destinations and reviews |
| `/bookings/` | holds, bookings, cancellation, tickets |
| `/payments/` | initiate, verify, status |
| `/company/` | company dashboard and `/company/requests/` |
| `/support/` | contact form |

More in [`docs/API.md`](docs/API.md) and [`docs/USER_ACCOUNTS.md`](docs/USER_ACCOUNTS.md).

## 12. Development workflow
After changing a model:
```bash
python manage.py makemigrations
python manage.py migrate
```
Commit the migration files. Before pushing:
```bash
cd Backend
python manage.py test

cd ../Frontend
npm run lint
npm run build
```
To add a feature: model → migration → serializer → view → URL → React page → route in `App.jsx` → test on PostgreSQL. SQLite can hide database locking errors.

## 13. Your own Git repository
Skip this if you cloned the project. From the project root:
```bash
git init
git add .
git status          # confirm no .env, env/, node_modules/ or media/
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-name>/<your-repo>.git
git push -u origin main
```
For later work:
```bash
git checkout -b feature/short-name
git add .
git commit -m "Describe the change"
git push -u origin feature/short-name
```
Then open a pull request. `Backend/media/` is ignored, so uploaded photos are not shared through Git.

## 14. Troubleshooting
| Problem | Fix |
|---|---|
| `Set SECRET_KEY` error | Create `Backend/.env` |
| Database connection fails | Check PostgreSQL is running and the `DB_*` values |
| PowerShell blocks activation | `Set-ExecutionPolicy -Scope Process RemoteSigned` |
| Site cannot reach the API | Start the backend; check `VITE_API_URL` |
| Only one seat or none | Generate seats before creating the trip |
| Changes not showing | Run `migrate`, restart, press `Ctrl + F5` |

## 15. Before going live
- Set `DEBUG=False`, a strong `SECRET_KEY` and your real `ALLOWED_HOSTS`.
- Set the frontend origin in `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.
- Use HTTPS, real email settings and live payment keys with `PAYMENT_SANDBOX=False`.
- Run `python manage.py collectstatic` and serve with Gunicorn (on Linux).
- Arrange media storage, database backups and the scheduled jobs.