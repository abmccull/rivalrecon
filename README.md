# RivalRecon

RivalRecon is a competitive-review intelligence app for consumer packaged goods. A user submits a product URL, a worker scrapes reviews, and the app stores analysis for the dashboard and reports.

This repository is the canonical monorepo:

- `app/` — Next.js 15 frontend
- `backend/` — Express API, Redis/Celery task handoff, and the Python worker in `backend/worker/`

Related repositories `rivalrecon1`, `rivalrecon-frontend`, and `rivarecon-backend` are historical splits. They are documented in [`docs/CONSOLIDATION-REPORT.md`](docs/CONSOLIDATION-REPORT.md). Do not treat them as the source of truth for new work. This health pass does not delete or archive them.

## Requirements

- Node.js 20+
- npm
- Redis, for the API and worker
- Python 3, for `backend/worker`
- A Supabase project, Stripe keys, and the worker API keys listed in `.env.example`

## Setup

```bash
npm ci
cp .env.example .env
cp app/.env.local.example app/.env.local   # if you use the app-local example
```

Fill in real values. Do not commit `.env` files. The frontend can compile without live credentials; sign-in, billing, and data access need the real project values.

Required frontend variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` for admin and webhook routes
- `STRIPE_SECRET_KEY` and the Stripe publishable key used by checkout

Required backend and worker variables are listed in `.env.example`, `backend/.env.example`, and `backend/worker/.env.example`.

## Commands

Install from the repository root so npm workspaces resolve.

```bash
npm ci
npm run dev:all
```

The root `package.json` scripts `build`, `lint`, and `test` currently fail even when the app and backend are healthy:

- `backend` has no `build` or `lint` script
- `app` has no `test` script

Open Dependabot pull requests #3 and #4 already change `package.json`, `app/package.json`, `backend/package.json`, and `package-lock.json`. This branch leaves those files untouched. Until those pull requests are resolved, use the commands CI runs:

```bash
cd app && npx tsc --noEmit
cd app && npm run lint
cd app && npm run build
cd backend && npm test
```

Backend unit tests mock Redis. They do not need a live Redis instance.

## Continuous integration

`.github/workflows/ci.yml` installs dependencies, typechecks, lints, and builds the app, then runs backend tests. It does not deploy.

## Health and consolidation

- [`docs/HEALTH-PASS.md`](docs/HEALTH-PASS.md) records the baseline failures and the checks that now pass.
- [`docs/CONSOLIDATION-REPORT.md`](docs/CONSOLIDATION-REPORT.md) compares the four repositories and proposes a single-repo migration. No repository is deleted or archived by that plan until a later, explicit decision.

## Architecture notes

[`ARCHITECTURE.md`](ARCHITECTURE.md) describes the Next.js app, Express API, Supabase, Redis, and Celery worker. Treat hostnames and webhook URLs in that file as historical; confirm current deployment targets before changing production systems.

## Dependency advisories

`npm audit` on the current lockfile reports 47 advisories (6 low, 11 moderate, 21 high, 9 critical). Dependency bumps belong in the open Dependabot pull requests, which this branch does not modify.
