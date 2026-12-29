# RivalRecon consolidation report

Date: 2026-12-29  
Canonical repository: `abmccull/rivalrecon`  
This report is read-only with respect to the other repositories. Nothing was deleted, archived, deployed, or migrated in production.

## Repositories

| Repository | Visibility | Default branch | Last commit on default branch | Tracked files | Role |
| --- | --- | --- | --- | --- | --- |
| `abmccull/rivalrecon` | Public | `main` | 2025-05-06, `2f736d9` "Update reCAPTCHA implementation for production and improve OAuth redirects" | 254 | Original monorepo: Next.js app, Express API, Celery worker |
| `abmccull/rivalrecon1` | Private | `main` | 2025-05-12, `564ede7` "fix: prevent cookie errors during static build of auth-protected routes" | 203 | Recovery copy of the monorepo after `app/src/lib` disappeared from `rivalrecon` |
| `abmccull/rivalrecon-frontend` | Private | `main` | 2026-02-27, `f30df03` "Merge pull request #2 from abmccull/vercel/react-server-components-cve-vu-7s3sgi" | 220 | Frontend-only Next.js app, later than the other splits |
| `abmccull/rivarecon-backend` | Private | `main` | 2025-05-19, `b0b99ff` "Fix pagination in Amazon review scraping" | 54 | Backend-only API, worker, edge function, and DigitalOcean deploy workflow |

Open pull requests on `rivalrecon` at the start of this work were Dependabot #3 and #4. Both change only `package.json`, `app/package.json`, `backend/package.json`, and `package-lock.json`.

## What each repository contains

### `rivalrecon`

npm workspaces monorepo.

- `app/`: Next.js 15.3.1 App Router UI, dashboard, reports, settings, Stripe routes, reCAPTCHA, i18n switcher, and a large `src/components/analysis` set.
- `backend/`: Express server, webhook and submission routes, Redis task manager, DeepSeek helper, and Python worker.
- Unique material versus `rivalrecon1`: analysis UI, Stripe admin/cron/webhook routes, i18n, reCAPTCHA components, subscription SQL, `ARCHITECTURE.md`, and backend scripts `poll_submissions.js`, `test_scraper.py`, `trigger_task.py`.
- Broken on `main` before this health pass: `.gitignore` ignored `app/src/lib`, the analysis detail page was empty, typecheck/lint/build/test failed, and there was no CI workflow.

### `rivalrecon1`

Private monorepo snapshot from 2025-05-12. It restored `app/src/lib` and added a static-build cookie guard. It does not contain the later analysis component set that still lives in `rivalrecon`. Root README matches the stale profile-management text. Health checks: install passed; test, lint, and build failed.

Compared with `rivalrecon` default branches: 156 common paths, 78 identical, 78 changed, 98 only in `rivalrecon`, 47 only in `rivalrecon1`.

The 47 `rivalrecon1`-only paths include the entire `app/src/lib` tree, dashboard API routes, `subscribe` page, Vercel config, and subscription SQL scripts.

### `rivalrecon-frontend`

Private Next.js app. Newest default-branch commit of the four repositories, 2026-02-27, and the only tree on Next.js 15.3.8. It evolved from the `rivalrecon1` app, not from the `rivalrecon` analysis UI.

Compared with `rivalrecon1/app`: 148 common paths, 109 identical, 39 changed, 72 only in the frontend repo, 5 only in `rivalrecon1/app`.

Compared with `rivalrecon/app`: 113 common paths, 48 identical, 65 changed, 107 only in the frontend repo, 89 only in `rivalrecon/app`.

Frontend-only product surface includes marketing and support pages (`about`, `blog`, `careers`, `contact`, `help`, `privacy`, `integrations`, `case-studies`, `api-docs`), a roadmap/feature-request board, `subscribe`, dashboard API routes, and extra public assets. It does not include the `rivalrecon` analysis component library, reCAPTCHA UI, or i18n switcher.

No GitHub Actions workflows. Lint and production build failed in a clean environment. `next.config.ts` allows `rivalrecon.com` and `*.vercel.app`.

### `rivarecon-backend`

Private backend repository. Newest backend/worker code, last updated 2025-05-19.

- Same Express layout as `rivalrecon/backend`, plus `config/edge-function-config.js`, `supabase/functions/submission-handler`, worker package init, Celery start scripts, and `.github/workflows/deploy.yml`.
- `backend/worker/worker.py` is 1730 lines here versus 1534 lines in `rivalrecon`. The newer worker pages existing review IDs from Supabase and stops RapidAPI review pagination after repeated duplicate pages.
- Seven shared backend files differ: `routes/webhooks.js`, `services/deepseekService.js`, `services/taskManager.js`, `worker/celery_app.py`, `worker/requirements.txt`, `worker/tasks.py`, `worker/worker.py`.
- `rivalrecon` still has `poll_submissions.js`, `test_scraper.py`, `trigger_task.py`, and `TASK_MESSAGING_SOLUTION.md`, which this backend repo does not.
- Deploy workflow runs on push to `main`, treats `npm test` failure as success (`npm test || true`), and SSHs to DigitalOcean. This review did not run that workflow.
- Edge function default `WEBHOOK_URL` is `http://167.71.86.213:3001/webhooks/submission-created` when the env var is unset.
- README claims `build`, `lint`, and `test` scripts that the backend package does not define. Jest finds no tests. `dump.rdb` is tracked.

## Which repository is newest and most complete

Newest default-branch activity: `rivalrecon-frontend` on 2026-02-27.

Most complete product is a merge, not any single repository:

- Keep `rivalrecon` as the canonical tree because it still has the analysis UI, Stripe admin flows, i18n, and reCAPTCHA work.
- Take restored libraries, dashboard API routes, and the static-build cookie behavior from `rivalrecon1` / `rivalrecon-frontend`. This health pass already restored `app/src/lib` into `rivalrecon` and removed hardcoded fallbacks.
- Take marketing pages, roadmap, and the Next.js 15.3.8 bump from `rivalrecon-frontend` in a later change. The Next bump touches `app/package.json`, which open Dependabot PRs already edit.
- Take worker pagination/dedup, webhook hardening, the edge function, and worker scripts from `rivarecon-backend`. Do not copy the deploy workflow into an auto-deploy-on-main setup without a separate review. Do not copy the hardcoded webhook host as a default.

## Duplicated code

The four repositories are successive copies, not independent products.

- `rivalrecon` and `rivalrecon1` share 156 paths. Auth pages, dashboard shell, reports, settings, and most backend files are copies with drift.
- `rivalrecon-frontend` shares 148 paths with `rivalrecon1/app`. Marketing pages and the roadmap were added on top of that copy.
- `rivarecon-backend/backend` shares 19 paths with `rivalrecon/backend`. Twelve are identical; seven worker/API files diverged after the split.
- READMEs are duplicated and stale: both monorepos describe profile management; the frontend README is create-next-app text; the backend README advertises scripts that do not exist.
- Environment examples, Cursor rules, and webhook setup notes are copied across the private repos.

## What is broken

### `rivalrecon` before this pass

- `app/src/lib` missing because `lib/` was gitignored.
- Analysis detail page empty.
- `KeywordCloud.tsx` syntax error.
- App lint errors, including rules of hooks and raw anchor navigation.
- Production build failed on missing modules, then on module-scope Supabase and Stripe clients when env vars were absent.
- No tests, no CI, stale README.
- 47 npm audit findings.
- Root `build`/`lint`/`test` scripts do not match workspace scripts.

### Sibling repositories

- `rivalrecon1`: missing backend `build`/`lint` scripts, no tests, lint errors, production build requires a service-role key at import time.
- `rivalrecon-frontend`: lint errors, including a conditional hook on sign-up; production build requires a service-role key at import time; no CI.
- `rivarecon-backend`: no tests, README/script mismatch, deploy workflow ignores test failures, edge function falls back to a raw IP webhook URL, `dump.rdb` committed.

### Shared product risks

- Hardcoded Supabase anon keys and reCAPTCHA keys exist in sibling `env-config` files. They were not copied into this `rivalrecon` restore. Existing secrets already present in `rivalrecon` history or scripts were not rotated.
- Service-role clients were constructed at import time, so a missing key crashed `next build`.
- Database TypeScript types are stubs.
- Worker and webhook behavior has forked, so a fix in one repo does not land in the others.

## Recommended single-repo structure

Keep `abmccull/rivalrecon` as the only repository that receives new commits.

```text
rivalrecon/
  app/                      Next.js frontend
    src/app/                routes, including marketing pages imported later
    src/components/
    src/lib/                restored shared libraries
  backend/
    index.js
    routes/
    services/
    worker/                 Python Celery worker
    supabase/functions/     edge function, imported later
  docs/
    CONSOLIDATION-REPORT.md
    HEALTH-PASS.md
  .github/workflows/ci.yml  test/lint/typecheck/build only
```

Rules for the merged tree:

- One lockfile and one set of workspace scripts.
- CI runs typecheck, lint, build, and tests. Deploy stays a separate, manually approved workflow.
- Secrets come from environment variables. No hardcoded anon keys, service-role keys, reCAPTCHA secrets, or raw IP webhook defaults.
- `rivalrecon1`, `rivalrecon-frontend`, and `rivarecon-backend` stay available as read-only history until Alec decides otherwise. This plan does not delete or archive them.

## Step-by-step migration plan

1. Land this health-pass pull request on `rivalrecon` after review. Confirm CI is green: app typecheck, lint, build, and backend tests.
2. Resolve or close Dependabot PRs #3 and #4, then update workspace scripts so root `build`, `lint`, and `test` call real commands. Re-run `npm audit` and take the dependency upgrades in a dedicated PR.
3. Diff `rivarecon-backend` worker, webhook, task manager, DeepSeek helper, and requirements against `rivalrecon/backend`. Port pagination, duplicate-page stops, and review-id paging. Keep `rivalrecon`-only scripts unless they are obsolete.
4. Copy `backend/supabase/functions/submission-handler` and its README into `rivalrecon`. Require `WEBHOOK_URL` and `WEBHOOK_SECRET`; remove the raw IP default.
5. Copy frontend-only marketing, help, legal, and roadmap pages from `rivalrecon-frontend` into `rivalrecon/app`, resolving overlaps with the current dashboard and reports UI. Do this after the analysis routes compile, which they now do.
6. Port the frontend static-build and cookie fixes that are not already in the restored `app/src/lib/supabase/server.ts`.
7. Upgrade Next.js from 15.3.1 to the frontend's 15.3.8 or later in the same dependency PR as the audit fixes, because that edits `app/package.json`.
8. Replace stub `database.types.ts` with generated types from the Supabase project. Do not run production migrations as part of that typing change.
9. Add frontend tests for auth redirects and analysis rendering. Expand backend tests around webhook auth and task enqueue.
10. Point Vercel and the API host at `rivalrecon` only after a preview deployment is reviewed. Do not change production DNS, data, or DigitalOcean processes from this report.
11. After the merged app and worker have been running from `rivalrecon`, decide separately whether the other repositories should be archived. Do not delete them as part of the code migration.

## Out of scope for this report

- No repository was deleted or archived.
- No production deploy, database migration, secret rotation, or message was sent.
- Sibling repositories were cloned and read only.
