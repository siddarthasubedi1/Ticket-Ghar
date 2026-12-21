# API reference (overview)

Base URL (dev): `http://127.0.0.1:8000`. All bodies are JSON unless noted. Lists are paginated (`PAGE_SIZE = 20`).
Authenticated calls send `Authorization: Bearer <access_token>`. Access tokens last **15 minutes**, refresh tokens
**1 day** (rotated and blacklisted on refresh). Company-dashboard calls may add `X-Company-Id: <id>`.

Exact request/response fields live in each app's `serializers.py`. When you add or change an endpoint, update this file.

## Accounts — `/accounts/`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `register/` | public (throttled) | Create a customer account |
| POST | `login/` | public (throttled) | Returns access + refresh tokens |
| POST | `token/refresh/` | refresh token | Rotate tokens |
| POST | `logout/` | user | Blacklist the refresh token |
| GET / PATCH | `profile/` | user | View or update own profile |
| POST | `change-password/` | user | Change password (revokes old tokens) |
| POST | `password-reset/` | public | Email a reset link |
| POST | `password-reset/confirm/` | public | Set a new password with the token |

## Providers — `/providers/`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `my-companies/` | user | Companies the user belongs to |
| GET | `public/` | public | Approved companies |
| POST | `invitations/validate/` | public | Check an invitation token |
| POST | `invitations/accept/` | public | Accept an invitation and join a company |

## Browse — `/transport/`, `/activities/`, `/packages/`, `/catalog/`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/transport/buses/` | public | Search bus trips |
| GET | `/transport/flights/` | public | Search flights |
| GET | `/transport/trips/<id>/` | public | Trip detail |
| GET | `/activities/` · `/activities/<id>/` | public | Cable car / paragliding |
| GET | `/packages/` · `/packages/<id>/` | public | Travel packages |
| GET | `/catalog/destinations/` · `/catalog/destinations/<slug>/` | public | Destinations |
| POST | `/catalog/reviews/` | user | Submit a review |
| POST | `/support/contact/` | public (throttled) | Contact form |

## Bookings — `/bookings/`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `trips/<trip_id>/seats/` | public | Seat map with availability |
| POST | `hold/` | user | Hold specific seats (creates a PENDING booking) |
| POST | `hold-capacity/` | user | Hold quantity on a time slot or departure |
| GET | `my/` | user | My bookings |
| GET | `<code>/` | owner | Booking detail |
| POST | `<code>/cancel/` | owner | Cancel and calculate refund |
| GET | `<code>/ticket/` | owner | Ticket data |
| GET | `<code>/ticket/qr/` | owner | QR image |
| POST | `verify-ticket/` | platform admin | Verify a scanned ticket |

## Payments — `/payments/`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `initiate/` | user (throttled) | Start an eSewa or Khalti payment for a booking |
| POST | `<reference>/verify/` | throttled | Verify with the gateway and confirm the booking |
| GET | `<reference>/` | user | Payment status |

## Company dashboard — `/company/`

Requires an active membership in an **approved** company.

`me/`, `overview/`, `vehicles/` (+ `<id>/`, `<id>/photos/`), `routes/`, `trips/` (+ `<id>/`, `<id>/seats/`),
`activities/`, `packages/`, `capacity/`, `bookings/` (+ `<code>/`), `customers/`, `revenue/`, `reviews/`, `profile/`.

## Errors

Errors use a consistent JSON shape produced by `backend/exceptions.py`. Throttled requests return `429`.
