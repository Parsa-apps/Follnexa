# Follnexa Deployment

## Web deployment

The web app is a Next.js application in `apps/web`.

### Self-hosted / Node runtime
1. Install dependencies: `npm ci`
2. Configure environment variables from `.env.example`
3. Build: `npm run build`
4. Start: `npm run start`

Ensure persistent storage for:
- SQLite DB (`FOLLNEXA_DB_PATH`)
- uploads (`FOLLNEXA_UPLOAD_DIR`)

### CI
GitHub Actions workflow: `.github/workflows/ci.yml`
- installs dependencies
- runs static audit
- runs typecheck
- runs tests
- builds web
- uploads `.next` artifact

## Android deployment

GitHub Actions workflow: `.github/workflows/android.yml`

### Debug APK
Runs on push/PR/manual dispatch. Uploads `follnexa-debug-apk` artifact.

### Release APK
Runs on non-PR events after debug build. Requires secrets:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

If secrets are missing, release build is skipped with an explicit step summary. No fake signing credentials are generated.

## Supabase / production database

Current runtime: SQLite + Next.js server services.
Production target artifacts: `supabase/migrations/*.sql`.

To deploy on Supabase:
1. Provision Supabase project.
2. Apply SQL migrations in order.
3. Configure Auth, Storage buckets, and secrets.
4. Deploy web app with environment variables.
5. Replace/adapter data layer if moving from SQLite runtime to Supabase/Postgres runtime.

## Backups & recovery

- Back up SQLite DB file and uploads directory regularly.
- For Postgres/Supabase, use managed backups and PITR where available.
- Store migration files in version control; never edit applied migrations destructively.

## Observability

- Server logs through Next.js/runtime logs.
- Audit logs and security events stored in DB tables.
- CI failures visible in GitHub Actions run logs.
