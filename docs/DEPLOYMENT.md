# Deployment

## Web

The web app is a Next.js standalone build (`output: "standalone"`).

```bash
npm run build
```

The standalone server can be run with Node.js:

```bash
npx next start -p 3000
```

Recommended runtime: any Node.js 22+ host with a writable directory for the SQLite file and uploads.

## Database

- Use `FOLLNEXA_DB_PATH` on persistent storage.
- Run migrations before traffic: `apps/web/db/migrations/001_init.sql` is applied on boot.

## Android

- Debug APK workflow: `.github/workflows/android-debug-apk.yml`.
- Release APK requires signing configuration; not configured yet — debug artifact only.

## CI

- `.github/workflows/web-ci.yml`: lint, typecheck, test, build on push/PR to main.
- `.github/workflows/android-debug-apk.yml`: debug APK on demand / path changes.

## External blockers

- Managed database (Postgres/Supabase) and SMS/email provider are not integrated yet.
- Release signing keys are not configured.
