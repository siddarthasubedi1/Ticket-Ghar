# Deployment planning

This repository contains a Django backend and a Vite frontend. This guide is a planning checklist, not a verified deployment recipe.

## Build and verify

1. Provision a PostgreSQL database and persistent storage for media.
2. Configure the backend environment for the target environment; see `Backend/backend/settings.py` for supported variables.
3. Install `Backend/requirements.txt`, run Django checks and tests, and apply reviewed migrations.
4. Build the frontend with `npm ci` and `npm run build` in `Frontend/`. Set `VITE_API_URL` to the deployed API origin before building.
5. Configure the web server to serve the frontend and route client-side paths to `index.html`. Configure the backend and media storage for the hosting platform.
6. Arrange periodic booking hold expiry and payment reconciliation, backups and operational monitoring.
7. Test registration, company onboarding, booking, cancellation and payment flows in staging. Confirm payment provider approval and credentials before enabling live payments.

Use the application's configuration and hosting provider documentation to complete deployment. No deployment has been validated by this document.
