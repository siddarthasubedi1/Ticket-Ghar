# Architecture

```text
 Browser (React SPA, Vite)
        │  JSON over HTTPS, JWT bearer token
        ▼
 Django + DRF  ── PostgreSQL
        │  └──── Redis (optional cache)
        ├── eSewa ePay v2 / Khalti ePayment v2   (payments app)
        └── SMTP                                  (password reset, invitations)
```

## Backend apps

| App | Responsibility |
| --- | --- |
| `accounts` | Custom `User` (email login, phone), JWT views, password reset, role resolution (`permissions.py`) |
| `providers` | `ServiceProvider` (BUS, FLIGHT, CABLE_CAR, PARAGLIDING, ADVENTURE), memberships (OWNER / MANAGER / STAFF), documents, invitations, onboarding events. Statuses: PENDING → APPROVED / REJECTED / SUSPENDED |
| `transport` | Routes, vehicles, seat layouts, trips, trip stops, flight details |
| `activities` | Cable car and paragliding activities and time slots |
| `packages` | Travel packages, departures, itinerary days |
| `catalog` | Destinations, facilities, airports, cancellation rules, FAQs, reviews, gallery images |
| `bookings` | Bookings, trip seats, passengers; holds, expiry, tickets (signed QR tokens), cancellation (`services.py`) |
| `payments` | Payment and refund records; gateway clients (`gateways.py`); verification and reconciliation (`services.py`) |
| `dashboard` | Company-facing API; `scope.py` restricts every query to the caller's company |
| `support` | Contact messages |

## Key design decisions

- **Business logic lives in `services.py`.** Views validate and delegate; this keeps booking and payment rules testable.
- **Seat integrity.** Seats and capacity are locked inside transactions (`lock_capacity`, `TripSeat` rows) before being held.
- **Holds expire.** Unpaid bookings expire after `SEAT_HOLD_MINUTES`; `release_expired_holds` and `reconcile_payments` clean up.
- **Never trust the browser for payment.** The backend verifies with the gateway (eSewa callbacks are HMAC-signed) before confirming.
- **Backend is the source of truth for roles.** The frontend only hides UI; every endpoint enforces permissions.
- **Money safety.** Duplicate and late payments raise refund requests; cancelled bookings are never revived. Cancelled trips refund in full (`cancel_trip_bookings`).
- **Token safety.** Short access tokens, rotating and blacklisted refresh tokens, revoked on password change.
- **Private files.** Provider documents are stored outside public media (`PRIVATE_MEDIA_ROOT`) and served via `/files/`.

## Frontend

- Routing in `src/App.jsx`: public layout, `GuestOnly`, `RequireAuth` (optionally by role), and a `/company` dashboard layout.
- `AuthContext` holds the session; `services/api.js` attaches tokens and handles refresh.
- Role names used by the guards: `CUSTOMER`, `COMPANY`, `ADMIN`.
