# Ticket Ghar

A Nepal-focused ticket booking marketplace for buses, flights, cable cars, paragliding and travel packages. Built with Django REST Framework and React.

## Features

- Customers: browse services, select seats or capacity, book, pay, view tickets and booking history.
- Providers: invitation-based onboarding, company dashboard, vehicles, trips, capacity, bookings, customers and revenue.
- Platform administrators: manage providers and catalog data through Django Admin; ticket verification in the staff area.
- Payments: eSewa and Khalti integrations, payment verification, refunds and reconciliation.
- Booking holds, expiry, QR tickets, reviews and contact messages.

## Stack

Django 6.1, DRF, SimpleJWT, PostgreSQL, optional Redis, React 19, Vite 8, Tailwind CSS 4, React Router and Lucide. SQLite is available for local development.

## Local setup

Use Python 3.12+ and a Node.js version compatible with Vite 8. Install Git and PostgreSQL if using the default database.

```bash
git clone https://github.com/siddarthasubedi1/Ticket-Ghar.git
cd Ticket-Ghar/Backend
python -m venv .venv
```

Activate on Windows PowerShell: `.\.venv\Scripts\Activate.ps1`.
On macOS/Linux: `source .venv/bin/activate`.

```bash
pip install -r requirements.txt
```

Create `Backend/.env` locally using the configuration below. Do not commit it. Generate a local key with `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"`.

```dotenv
DEBUG=True
SECRET_KEY=replace-with-generated-local-key
DB_ENGINE=sqlite
```

For PostgreSQL, omit `DB_ENGINE=sqlite` and set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` and `DB_PORT` for your local database. PostgreSQL is the default.

```bash
python manage.py migrate
python manage.py seed_catalog
python manage.py createsuperuser
python manage.py runserver
```

Backend: http://127.0.0.1:8000/ ; Django Admin: http://127.0.0.1:8000/admin/

In a second terminal, from the repository root:

```bash
cd Frontend
```

Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`; macOS/Linux: `cp .env.example .env`). Set `VITE_API_URL=http://127.0.0.1:8000`.

```bash
npm install
npm run dev
```

Open http://localhost:5173/. See [user accounts](docs/USER_ACCOUNTS.md) for creating customers and companies.

## Repository layout

- `Backend/`: Django project and apps for accounts, providers, transport, activities, packages, catalog, bookings, payments, dashboard and support.
- `Frontend/`: React pages, components, layouts, context and API services.
- `docs/`: API, architecture, user accounts and maintenance guides.

## Background commands

From `Backend/`:

```bash
python manage.py release_expired_holds
python manage.py reconcile_payments
```

Run these periodically in an appropriate deployment scheduler. Consult each command's `--help` before running against production data. `create_trip_seats` is also available for seat creation.

## Development checks

```bash
cd Backend
python manage.py check
python manage.py makemigrations --check
python manage.py test
```

From `Frontend/`:

```bash
npm run lint
npm run build
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [User accounts](docs/USER_ACCOUNTS.md)
- [Maintaining](docs/MAINTAINING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Security reporting](SECURITY.md)
- [Frontend setup](Frontend/README.md)

## Project status

Payment integrations require provider credentials and testing. Local setup alone does not establish that live payments or deployment are ready. See the deployment guide before launching.

## Contributing

Use a feature branch, include relevant tests and migrations, and update documentation when behavior changes. See [maintainer guide](docs/MAINTAINING.md).

## License

No license is granted by this README. Add a LICENSE file with the chosen terms before advertising a license.
