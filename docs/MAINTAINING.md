# Maintaining Ticket Ghar

## Local development

Follow the root README for setup. Work on a short-lived branch and submit changes through a pull request. Keep unrelated changes separate.

## Review checklist

- Add tests for changed behavior and edge cases.
- Include new migrations with model changes; do not rewrite migrations already shared.
- Check booking, cancellation and payment behavior against the relevant service tests.
- Update API and user documentation when behavior changes.
- Do not commit local environment files, generated dependencies or private customer data.

## Checks

From `Backend/` with the virtual environment active:

```bash
python manage.py check
python manage.py makemigrations --check
python manage.py test
```

From `Frontend/`:

```bash
npm run lint
npm run build
```

## Releases

Use semantic versioning where applicable. Record changes in `CHANGELOG.md`, review migrations and test the release in a staging environment before deployment. Back up the database before applying production migrations.

## Background work

The booking app provides `release_expired_holds` and `create_trip_seats`; the payment app provides `reconcile_payments`. Read each command's `--help` for its arguments and intended use. Configure scheduling and monitoring separately for your deployment.
