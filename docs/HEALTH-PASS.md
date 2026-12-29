# RivalRecon health pass

Date: 2026-12-29  
Branch baseline: `main` at `2f736d91ab68c2fa1322a46b9ea37b80f5d264a6`  
Scope: restore a buildable `abmccull/rivalrecon` checkout and record remaining gaps. Dependency manifests were left unchanged because open pull requests #3 and #4 already edit them.

## Baseline on `main`

`npm ci` succeeded (1255 packages). `npm audit` reported 47 vulnerabilities: 6 low, 11 moderate, 21 high, 9 critical.

| Check | Result on `main` |
| --- | --- |
| `npm run build` | Failed. `backend` has no `build` script. The Next.js app failed with `Module not found: Can't resolve '@/lib/...'`. |
| `npx tsc --noEmit` in `app/` | Failed. `KeywordCloud.tsx` had a syntax error, which hid later errors. |
| `npm run lint` | Failed. `backend` has no `lint` script. The app reported 228 ESLint errors. |
| `npm test` | Failed. Backend Jest found no tests. `app` has no `test` script. |
| CI | No application workflow. The only automation was Dependabot. |
| README | Root README described profile management only. `app/README.md` was create-next-app boilerplate. |

The missing `@/lib` modules were caused by the root `.gitignore` rule `lib/`, which ignored `app/src/lib/` as well as Python library directories. The analysis detail page `app/src/app/(dashboard)/analysis/[id]/page.tsx` was an empty file.

## What this pass changed

- Narrowed the Python ignore rules to `/lib/` and `/lib64/`, and un-ignored `app/src/lib/`.
- Restored `app/src/lib` from `rivalrecon1`, then removed hardcoded Supabase and reCAPTCHA fallbacks. Missing secrets now stay empty.
- Restored a real analysis detail page and fixed compile, hook, and link errors that blocked typecheck, lint, and build.
- Made admin Supabase clients lazy, and let the production build construct placeholder Supabase and Stripe clients when env vars are absent. Placeholders are not credentials. Runtime still needs real values.
- Added backend Jest tests for Celery message envelopes and the logger.
- Added `.github/workflows/ci.yml`.
- Rewrote the root and app READMEs.

## Checks after the pass

These commands were run locally on this branch:

| Check | Result |
| --- | --- |
| `cd app && npx tsc --noEmit` | Pass |
| `cd app && npm run lint` | Pass, with historical warnings left as warnings |
| `cd app && npm run build` | Pass without live credentials |
| `cd backend && npm test` | Pass |
| Root `npm run build`, `npm run lint`, `npm test` | Still fail because workspace scripts are missing. Those scripts live in files frozen by pull requests #3 and #4. |

## Remaining gaps

- 47 npm audit findings, including 9 critical. Fix them through the Dependabot pull requests or a later dependency PR.
- Root workspace scripts still need `build`/`lint` on the backend and `test` on the app.
- ESLint still reports unused variables, `any`, and unescaped entities as warnings.
- `app/src/lib/supabase/database.types.ts` is a stub, so dashboard queries use local casts.
- `ARCHITECTURE.md` still names a historical Supabase host and webhook target.
- `dump.rdb` is tracked. It was left in place.
- Sibling repositories still fail their own install/build/lint/test checks. See the consolidation report.

## Sibling baseline, read-only

| Repository | Install | Test | Lint | Build |
| --- | --- | --- | --- | --- |
| `rivalrecon1` | Pass | Fail: no Jest tests, app has no test script | Fail: ESLint errors, including a conditional hook | Fail: backend has no `build` script; Next build fails because the service-role key is missing |
| `rivalrecon-frontend` | Pass | No test script | Fail: ESLint errors, including a conditional hook | Fail: Next build fails because the service-role key is missing |
| `rivarecon-backend` | Pass | Fail: no Jest tests | No lint script at the backend package used by the root build | Fail: root `build` calls a missing backend `build` script |

No sibling repository was modified.
