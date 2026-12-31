# Creating and using the three user types

Ticket Ghar has **Admin**, **Company** and **Customer** users. This guide shows how to create each one locally and
what you will see after logging in.

Prerequisites: backend running at `http://127.0.0.1:8000`, frontend at `http://localhost:5173`, migrations applied
(`python manage.py migrate`) and `DEBUG=True` in `Backend/.env` (so emails print in the terminal).

---

## 1. Admin (platform owner)

**Create**

```bash
cd Backend
python manage.py createsuperuser
```

You will be asked for **email**, **first name**, **last name** and a **password** (8+ characters, not too common).

**Log in**

- Website: <http://localhost:5173/login> → you land on **`/staff` (Admin area)**.
- Django Admin: <http://127.0.0.1:8000/admin/> (same email and password).

**What the Admin can do**
- *Admin area (`/staff`)*: verify a ticket by pasting the QR text, and jump to Django Admin pages for companies, bookings, payments, refunds and contact messages.
- *Django Admin*: add and approve companies, manage users (activate, suspend, deactivate), catalog data (destinations, facilities, airports, gallery images), trips, packages and activities.

---

## 2. Company (bus, flight, cable car, paragliding or adventure operator)

Companies **cannot self-register**. The Admin creates them.

**Create the company and its owner**

1. Log in to Django Admin → **Providers → Service providers → Add**.
2. **Company** section: name, provider type (Bus, Flight, Cable Car, Paragliding or Adventure), registration number, email, phone, address, and so on.
3. **Owner** section: owner email, first name, last name, phone (Nepali mobile: 10 digits starting 97 or 98) and designation.
   - If the email already belongs to a **customer**, tick **“Use the existing customer account…”**. That customer becomes the owner and keeps their password.
4. **Approval**: tick **Approve the company immediately** to skip review. Otherwise the company starts as *Pending*; later select it in the list and use the **Approve** action. Only **Approved** companies can use the dashboard.
5. Save.

**Activate the owner (new email address)**

- A single-use invitation is emailed (valid 72 hours by default, `INVITATION_TTL_HOURS`).
- In local development the email is printed in the **backend terminal**. Copy the link, which looks like  
  `http://127.0.0.1:5173/accept-invite?token=...`
- Open it, set a password, then log in at `/login`.
- Link expired or lost? In the company list, select the company and run **Resend invitation**.

**Log in**: <http://localhost:5173/login> → you land on **`/company`**.

**What the company can do**

| Page | Purpose |
| --- | --- |
| Overview | Key numbers at a glance |
| Vehicles | Add vehicles, seat layouts, photos |
| Trips | Create trips from routes; view each trip's seat map |
| Capacity | Time slots (activities) and departures (packages) |
| Bookings | All bookings for this company |
| Customers | People who booked |
| Revenue | Earnings (Owner and Manager only) |
| Reviews | Customer reviews |
| Profile | Logo, cover image, tagline, amenities |

**Add managers and staff**

In Django Admin open the company → **Memberships** section → add a row: choose the user, role **Manager** or **Staff**, tick *Is active*, save.
The user must already have an account (a registered customer works). Next login they will be sent to `/company`.

| Company role | Can view | Can change data | Can see revenue |
| --- | --- | --- | --- |
| Owner | yes | yes | yes |
| Manager | yes | yes | yes |
| Staff | yes | no | no |

Editing the **company profile** is limited to the Owner.

**If a company user is sent to “forbidden” or sees no data:** check that the company status is **Approved**, the membership is **active**, and the user account is **active**.

---

## 3. Customer (traveller)

**Create**

- Open <http://localhost:5173/register> and fill in email, first and last name, phone (optional), password, confirm password and accept the terms.
- Registration logs you in immediately.

**Log in**: <http://localhost:5173/login> → you land on the home page.

**What the customer can do**

- Search and book buses, flights, cable cars, paragliding and packages (searching works without an account)
- **My bookings** (`/booking`): see all bookings, open one to view its digital QR ticket or cancel
- **Checkout** (`/checkout/<code>`): pay with eSewa, Khalti or cash before the hold expires (10 minutes by default)
- **Profile** (`/profile`): update personal details, including gender; change password at `/change-password`
- Reset a forgotten password at `/forgot-password` (the email prints in the backend terminal in development)

---

## 4. Testing all three at once

Use separate browser profiles or a private window for each role, because only one user can be logged in per browser session.

| Browser window | Account | Expected landing page |
| --- | --- | --- |
| Normal | Admin | `/staff` |
| Private | Company owner | `/company` |
| Second private / another browser | Customer | `/` |

Suggested walkthrough:

1. **Admin** creates a Bus company (approved) and, in Django Admin, adds a **Route**, **Vehicle** and **Trip** (or lets the company do it).
2. **Company owner** logs in, opens *Vehicles* and *Trips*, and checks the trip appears.
3. **Customer** searches *Buses*, selects seats, and books. Payment runs in sandbox mode (`PAYMENT_SANDBOX=True`) and needs eSewa/Khalti test credentials in `.env`.
4. **Company owner** sees the booking under *Bookings*.
5. **Admin** pastes the ticket's QR text into *Verify a ticket* on `/staff`.

## 5. Troubleshooting

| Problem | Fix |
| --- | --- |
| Invitation email never arrives | Keep `DEBUG=True` so it prints in the terminal, or configure `EMAIL_*` in `.env`; then use **Resend invitation** |
| “Invitation invalid or expired” | Run **Resend invitation** in Django Admin |
| Company user lands on the home page, not `/company` | Company is not Approved, or the membership is inactive |
| Customer cannot open `/staff` or `/company` | Expected: those pages are restricted (they see “forbidden”) |
| “This email is already registered” on register | That email already has an account; log in or use another email |
| Existing customer should become a company owner | Tick the “existing customer account” box when creating the company |
| Locked out of Admin | `python manage.py changepassword <email>` |
