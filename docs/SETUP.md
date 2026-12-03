# Follnexa Setup

## Prerequisites
- Node.js >= 22.5.0
- npm >= 10
- Git

Optional for Android local builds:
- JDK 17
- Android SDK / Android Studio
- Gradle wrapper (included)

## Web + Core

```bash
git clone https://github.com/Parsa-apps/Follnexa.git
cd Follnexa
npm ci
cp .env.example .env
npm run dev
```

Default web URL: `http://localhost:3000`

## Environment variables

See `.env.example`. Key variables:

- `FOLLNEXA_APP_URL` - public base URL
- `FOLLNEXA_DB_PATH` - SQLite database path
- `FOLLNEXA_MIGRATIONS_DIR` - SQL migrations directory
- `FOLLNEXA_UPLOAD_DIR` - local upload directory
- `FOLLNEXA_DEV_EMAILS` - development email behavior
- `FOLLNEXA_EMAIL_WEBHOOK_URL` / `FOLLNEXA_EMAIL_WEBHOOK_SECRET` - optional email webhook

Never commit real `.env` files or secrets.

## Database

SQLite migrations are applied automatically on server startup.

Manual commands:

```bash
npm run db:check --workspace @follnexa/web
npm run db:seed --workspace @follnexa/web
```

## Quality gates

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Android

Source: `apps/android`

GitHub Actions builds debug APK automatically via `.github/workflows/android.yml`.

Local build (when Android SDK is available):

```bash
cd apps/android
./gradlew :app:assembleDebug
```

Override API endpoint:

```bash
./gradlew :app:assembleDebug -PapiBaseUrl=https://api.example.com
```

## Supabase/PostgreSQL

SQL artifacts:
- `supabase/migrations/001_follnexa_core.sql`
- `supabase/migrations/002_rls_storage_and_policies.sql`

These are provided for Supabase deployment. The current working runtime uses SQLite with custom server services.
