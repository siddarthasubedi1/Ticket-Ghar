# Maintainer guide — how to run this repository

This page describes how Ticket Ghar's repository is kept healthy: branching, reviews, releases,
dependencies, secrets and housekeeping.

## 1. One-time GitHub setup

**Settings → General**
- Add a description, website and topics (`django`, `react`, `nepal`, `ticketing`, `booking`, `esewa`, `khalti`).
- Under *Pull Requests*: enable **Allow squash merging** only, set the default message to *Pull request title and description*, and enable **Automatically delete head branches**.

**Settings → Branches → Add branch protection rule for `main`**
- ✅ Require a pull request before merging (1 approval; dismiss stale approvals)
- ✅ Require status checks to pass: `Backend (Django)` and `Frontend (React)`
- ✅ Require branches to be up to date before merging
- ✅ Require conversation resolution
- ✅ Block force pushes and deletions
- (Solo maintainer: you can leave approvals at 0 but keep the CI requirement.)

**Settings → Code security**
- Enable **Dependabot alerts**, **Dependabot security updates**, **Secret scanning** and **Push protection**.
- Enable **Private vulnerability reporting** (used by `SECURITY.md`).

**Labels** — create: `bug`, `enhancement`, `documentation`, `good first issue`, `help wanted`, `security`, `dependencies`, `payments`, `breaking-change`.

## 2. Branching model (GitHub Flow)

- `main` is always deployable. No direct pushes.
- Work happens on short-lived branches: `feat/…`, `fix/…`, `docs/…`, `refactor/…`, `chore/…`.
- Every change goes through a pull request and **squash merge**, so `main` has one clean Conventional-Commit per change.
- Hot fixes use the same flow with a `fix/` branch and are tagged as a patch release right after merge.

Daily routine:

```bash
git switch main && git pull
git switch -c feat/short-description
# ...work, commit...
git push -u origin feat/short-description
# open PR → CI → review → squash merge → branch auto-deleted
git switch main && git pull && git branch -d feat/short-description
```

## 3. Reviewing pull requests

Check for:
1. Does it do one thing, and is the description clear?
2. Tests for new rules; CI is green.
3. Model change → migration included and not editing an already-merged migration.
4. Permissions: new endpoints use the correct permission class and company scoping.
5. Money and seats: transactions, locking and server-side payment verification are intact.
6. No secrets, personal data, large binaries or `node_modules`/venv in the diff.
7. Docs, `.env.example`, `docs/API.md` and the CHANGELOG are updated when behaviour changes.

`CODEOWNERS` automatically requests review for payments, accounts, bookings and CI changes.

## 4. Issues and project tracking

- Triage new issues within a few days: label, ask for missing info, or close as duplicate/won't-fix.
- Use milestones for releases (`v0.2.0`) and a GitHub Project board with columns *Backlog → In progress → In review → Done*.
- Link PRs to issues with `Closes #n`.
- Mark beginner-friendly tasks `good first issue`.

## 5. Versioning and releases

Follow [Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`.

| Change | Bump |
| --- | --- |
| Breaking API/data change | MAJOR |
| New backwards-compatible feature | MINOR |
| Bug fix | PATCH |

Release steps:

```bash
git switch main && git pull
# 1. Move "Unreleased" entries in CHANGELOG.md under the new version and date
git commit -am "chore(release): v0.2.0"
git tag -a v0.2.0 -m "v0.2.0"
git push origin main --tags
```

Then create a **GitHub Release** from the tag (use *Generate release notes*) and deploy
(see [`DEPLOYMENT.md`](DEPLOYMENT.md)).

## 6. Database migrations

- Run `python manage.py makemigrations` and commit the file in the same PR as the model change.
- Never edit or delete a migration that is already on `main`; add a new one.
- CI fails if migrations are missing (`makemigrations --check`).
- Before releasing, back up the production database, then run `python manage.py migrate`.
- Destructive changes (dropping columns/tables) take two releases: stop using the field first, remove it later.

## 7. Dependencies

- Dependabot opens weekly PRs for `pip`, `npm` and GitHub Actions. Merge patch/minor updates when CI is green.
- Read changelogs for major bumps (Django, DRF, React, Vite) and test booking + payment flows manually.
- Commit `Frontend/package-lock.json`. Keep `Backend/requirements.txt` ranges intentional.
- Security advisories: handle within days, label `security`.

## 8. Secrets and sensitive files

- `.env` files are git-ignored; only `.env.example` files are committed.
- If a secret is ever committed or pushed: **rotate it first** (Django `SECRET_KEY`, DB password, SMTP password, eSewa/Khalti keys), then clean history if needed. Deleting the file in a new commit does not remove it from history.
- Verify nothing sensitive is tracked:

  ```bash
  git ls-files | grep -E '(^|/)\.env$|\.sqlite3$|private_media|/env/|/venv/|node_modules'
  ```

  The command should print nothing.
- Uploaded media, provider documents and local databases must never be committed.

## 9. Keep the repo clean

- Don't commit virtual environments, `__pycache__`, `node_modules`, `dist`, logs, uploads or database files (all covered by `.gitignore`).
- If something was already tracked, untrack it without deleting it locally:

  ```bash
  git rm -r --cached Backend/env Backend/media
  git commit -m "chore: stop tracking local environment and media"
  ```
- Keep large binary assets out of git (use object storage or Git LFS).

## 10. Documentation upkeep

| When this changes… | Update… |
| --- | --- |
| Setup steps, commands, env vars | `README.md`, `Backend/.env.example` |
| Endpoints | `docs/API.md` |
| Structure, major design choices | `docs/ARCHITECTURE.md` |
| Server or hosting steps | `docs/DEPLOYMENT.md` |
| Anything user-visible | `CHANGELOG.md` |

## 11. Monthly maintenance checklist

- [ ] Merge or close Dependabot PRs
- [ ] Triage open issues and stale PRs
- [ ] Review Security → Dependabot / secret-scanning alerts
- [ ] Verify database and media backups restore correctly
- [ ] Confirm scheduled jobs (`release_expired_holds`, `reconcile_payments`) are running
- [ ] Review payment reconciliation logs for failures
- [ ] Update the CHANGELOG and cut a release if there are unreleased changes
