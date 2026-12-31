# Project audit

Based on reading the application code. "Fixed" items in the money and operator flows are covered by `Backend/payments/tests.py` unless marked otherwise. Live eSewa/Khalti, PostgreSQL concurrency and production hosting were not tested.

## Fixed
| Priority | Problem (what existed) | Why it matters | Files | Fix |
|---|---|---|---|---|
| Critical | A second successful payment was recorded with no refund | Customer charged twice | payments/services.py | Full refund request |
| Critical | Superseded attempts were never re-checked | Money taken, no ticket or refund | payments/services.py | Re-check for 24 h (no dedicated expiry case) |
| Critical | A cancelled trip left bookings confirmed | No refunds | bookings/services.py, signals.py | Cancel and refund in full |
| High | A late payment could revive a customer-cancelled booking | Unwanted booking | bookings/services.py | Refund instead |
| High | Photo upload trusted the browser content type | HTML could be served from /media/ | dashboard/views.py | Validate file contents and extension |
| High | Full refunds were subtracted twice | Wrong revenue | dashboard/views.py | Include refunded payments in gross |
| Medium | Contact messages had no admin screen | Messages unread | support/admin.py | Registered |
| Medium | Company could move a booked trip's time | Changes refund entitlement | dashboard/views.py | Blocked (not tested) |
| Medium | Expired holds counted toward the unpaid limit; parallel requests could pass it | Wrong rejections or bypass | bookings/views.py | Release first and lock the user (not tested) |
| Medium | Omitting weight bypassed activity limits | Safety | bookings/views.py | Required (not tested) |
| Medium | Bad filters caused server errors | 500 responses | dashboard/views.py | 400 responses |
| Medium | Seat count could differ from real seats | Wrong inventory | dashboard/serializers.py | Blocked |
| Medium | Phone required in UI and 97 numbers rejected | Lost sign-ups | RegisterForm.jsx | Optional, 97/98 |
| Low | Dates compared in UTC; migration held a Windows path | Off-by-one day; CI failure | bookings, dashboard, providers | Local date; callable storage |

## Still open
| Priority | Gap | Affected | Suggested fix |
|---|---|---|---|
| High | Refunds are recorded but money is returned by hand | payments/admin.py | Keep a daily refund routine; integrate gateway refund APIs later |
| High | Uploaded media is served only when DEBUG=True | backend/urls.py | Use object storage or the web server before launch |
| Medium | Only platform admins can verify QR tickets; no used/boarded state | bookings/views.py | Operator check-in with one-time use |
| Medium | Customers can review before travelling | catalog/views.py | Require a past departure |
| Medium | JWTs are kept in sessionStorage, readable by any injected script | services/api.js | Consider HttpOnly refresh cookies and a Content-Security-Policy |
| Medium | Lists load at most 100 items and filter in the browser | TransportSearch.jsx, Listing.jsx | Server-side filtering and paging |
| Medium | Company lists likely run extra queries per row | dashboard, transport serializers | Measure, then add select/prefetch |
| Medium | No tests for company permissions, packages, activities or frontend | tests | Add them |
| Low | Gallery uploads made outside the dashboard rely on admin trust | catalog | Keep admin access limited |
| Low | Some view/serializer logic is repeated across activities and packages | activities, packages | Refactor when next changed |

## Not supported by the backend (not faked in the UI)
Discounts, service charges, in-app notifications, and partial cancellation of passengers.

## Roadmap
1. Test sandbox eSewa and Khalti payments on PostgreSQL, including two-tab payments.
2. Production media, email, scheduled jobs (`release_expired_holds`, `reconcile_payments`) and backups.
3. Operator ticket check-in and permission tests.
4. Server-side search filters and query tuning.
