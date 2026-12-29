# RivalRecon frontend

Next.js 15 App Router application for RivalRecon. Setup, environment variables, and workspace commands are documented in the repository root `README.md`.

Local commands, from this directory:

```bash
npm run dev
npm run lint
npx tsc --noEmit
npm run build
```

The production build can complete without live credentials. Runtime still requires the Supabase, Stripe, and related environment variables listed in the root README.
