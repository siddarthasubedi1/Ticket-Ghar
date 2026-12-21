# Ticket Ghar – Frontend

React 19 + Vite 8 + Tailwind CSS 4 single-page app for [Ticket Ghar](../README.md).

## Setup

```bash
cp .env.example .env     # VITE_API_URL=http://127.0.0.1:8000
npm install
npm run dev              # http://localhost:5173
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |

## Source layout

- `src/pages/` – route-level pages; `src/pages/company/` is the company dashboard
- `src/components/` – reusable components grouped by feature (bus, seats, booking, auth, ...)
- `src/services/` – API client (`api.js`) and service wrappers
- `src/context/AuthContext.jsx` – login state and role handling
- `src/components/auth/Guards.jsx` – `RequireAuth` and `GuestOnly` route guards
- `src/layouts/` – shared layouts

Add your own hero image at `public/images/hero.jpg` (not bundled).
