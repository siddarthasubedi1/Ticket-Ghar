# API reference

Local base URL: `http://127.0.0.1:8000`. Routes below are mounted in `Backend/backend/urls.py`; see each app's `urls.py`, views and serializers for methods, permissions and exact payloads. This is an overview, not an exhaustive schema.

## Accounts (`/accounts/`)

Customer registration, login, token refresh, logout, profile, password change and password reset. See `Backend/accounts/urls.py` for paths.

## Providers (`/providers/`)

- `my-companies/` — current user's companies
- `public/` — public company list
- `invitations/validate/` and `invitations/accept/` — invitation onboarding

## Browse

- `/transport/` — bus and flight search, trips
- `/activities/` — activities and time slots
- `/packages/` — travel packages
- `/catalog/` — destinations and catalog content
- `/support/` — contact messages

## Bookings (`/bookings/`)

- `trips/<trip_id>/seats/` — seat map
- `hold/` and `hold-capacity/` — booking holds
- `my/` — current user's bookings
- `<code>/` and `<code>/cancel/` — detail and cancellation
- `<code>/ticket/` and `<code>/ticket/qr/` — ticket and QR
- `verify-ticket/` — ticket verification

## Payments (`/payments/`)

- `initiate/` — start payment
- `<reference>/verify/` — verify payment
- `<reference>/` — payment status

## Company dashboard (`/company/`)

`me/`, `overview/`, `vehicles/`, `routes/`, `trips/`, `activities/`, `packages/`, `capacity/`, `requests/`, `bookings/`, `customers/`, `revenue/`, `reviews/`, `profile/`.

`PATCH /company/trips/<id>/` with `{"status": "CANCELLED"}` cancels the trip and its bookings with full refunds. It cannot be reopened, and booked trips cannot change times. Invalid date or ID filters return 400.

Detail routes include `vehicles/<id>/`, `trips/<id>/`, `trips/<id>/seats/` and `bookings/<code>/`. Photo routes are defined in `Backend/dashboard/urls.py`.

Authenticated API calls use a bearer access token. Company selection and permissions depend on the authenticated membership. Consult the view and serializer before sending requests.
