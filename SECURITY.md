# Security Policy

Ticket Ghar handles accounts, bookings and payments, so we take security seriously.

## Supported versions

Only the latest release on `main` receives security fixes.

## Reporting a vulnerability

**Please do not open a public issue.** Instead:

1. Use GitHub's **[Report a vulnerability](https://github.com/siddarthasubedi1/Ticket-Ghar/security/advisories/new)** (private advisory), or
2. Email **siddarthasubedi1@gmail.com** with the subject `Ticket Ghar security`.

Include what you found, steps to reproduce, the affected endpoint or file, and the impact.

You can expect an acknowledgement within **72 hours** and a status update within **7 days**.
Please give us reasonable time to fix the issue before public disclosure.

## Scope

In scope: authentication and authorization, booking and seat-hold logic, payment verification
(eSewa/Khalti), file uploads and private documents, injection and XSS issues.

Out of scope: social engineering, denial-of-service through brute volume, issues in third-party
services, and missing best-practice headers with no demonstrable impact.

## Guidance for contributors and deployers

- Never commit `.env` files, keys or credentials. If a secret is ever pushed, **rotate it immediately**; deleting the commit is not enough.
- Run production with `DEBUG=False`, a 50+ character `SECRET_KEY`, HTTPS and `PAYMENT_SANDBOX=False` only with live credentials.
- Keep dependencies current (Dependabot is enabled).
