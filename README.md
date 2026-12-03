# Follnexa (فالنکسا)

**Grow Together. Create More.**

Follnexa is a legitimate creator-growth and digital-services marketplace built by Parsa Apps. It connects content creators, small businesses, social media managers, designers, editors, marketing specialists, campaign owners, and customers seeking real digital services.

> This repository was delivered as an autonomous execution mission. See `FOLLNEXA_MISSION.md` for the original mission brief.

## Repository

- Target repository: https://github.com/Parsa-apps/Follnexa
- Existing/source history preserved from the original Insta-Followring repository lineage.

## What is implemented

### Web application (`apps/web`)
- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS.
- Server-side API routes and services for auth, profile, sessions, marketplace, orders, campaigns, creators, points, referrals, notifications, content studio, and admin.
- SQLite runtime database with migrations in `apps/web/db/migrations` and runtime bootstrap/seed.
- Persian RTL and English LTR message support in the UI layer.
- Admin dashboard routes for users, services, orders, campaigns, points, transactions, referrals, audit, security, and settings.

### Core domain (`packages/core`)
- Shared domain types and business rules for points, orders/escrow, referrals, validation, and content ideas.
- Unit tests via Vitest.

### Android application (`apps/android`)
- Native Kotlin + Jetpack Compose + Material 3.
- MVVM-oriented structure with repository, session manager, encrypted token storage, DataStore preferences.
- Retrofit/OkHttp API client targeting the same Follnexa API.
- Screens for onboarding, auth, dashboard, marketplace, service detail, orders, campaigns, notifications, and profile/settings.
- Debug APK build configured in GitHub Actions; release APK build runs when signing secrets are provided.

### Supabase / PostgreSQL artifacts (`supabase/migrations`)
- `001_follnexa_core.sql`: core schema for PostgreSQL/Supabase.
- `002_rls_storage_and_policies.sql`: RLS policies, storage buckets/policies, updated_at triggers, admin helper.

### CI/CD (`.github/workflows`)
- `ci.yml`: install, static audit, typecheck, tests, web build, artifact upload.
- `android.yml`: debug APK build, artifact upload, optional signed release APK when secrets are configured.

## Architecture

| Layer | Technology | Status |
|---|---|---|
| Web | Next.js 16, React 19, TypeScript, Tailwind | Implemented, builds locally |
| Core domain | TypeScript package `@follnexa/core` | Implemented, tested |
| Android | Kotlin, Jetpack Compose, Material 3, Retrofit, DataStore | Implemented source, CI build configured |
| Local runtime DB | SQLite (`node:sqlite`) | Implemented, migrations + seed |
| Production DB target | Supabase/PostgreSQL SQL migrations + RLS | SQL artifacts provided; not live-provisioned |
| Auth | Custom server-side sessions + bearer tokens for API/Android | Implemented |
| Storage | Local upload dir for web runtime; Supabase storage policies provided | Partial/runtime-dependent |

## Security model

- Passwords hashed with bcrypt.
- Session tokens stored server-side as hashes; Android stores bearer token in EncryptedSharedPreferences.
- Same-origin checks and rate limiting in web API layer.
- Server-side validation with Zod and service-layer checks.
- Points balances are server-controlled; transactions recorded in ledger.
- Admin authorization enforced server-side.
- No fake followers/likes/bot engagement/Instagram password collection/unauthorized automation.
- `.env.example` files provided; no real secrets committed.

## Local setup (web)

Requirements: Node.js >= 22.5, npm.

```bash
npm ci
cp .env.example .env
npm run dev
# http://localhost:3000
```

Quality gates:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Database checks:

```bash
npm run db:check --workspace @follnexa/web
npm run db:seed --workspace @follnexa/web
```

## Android

Android source lives in `apps/android`. Local Android SDK/Gradle are not required in Termux; GitHub Actions builds the debug APK.

- Debug APK workflow: `.github/workflows/android.yml`
- API base URL can be overridden with Gradle property: `-PapiBaseUrl=https://your-api.example.com`

Release signing (optional):
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

If signing secrets are not configured, the workflow still produces a debug APK and reports the limitation.

## Supabase deployment

The working runtime in this repo is Next.js + SQLite for self-hosted/local execution. Supabase/PostgreSQL artifacts are provided for production migration:

1. Create a Supabase project.
2. Apply `supabase/migrations/001_follnexa_core.sql`.
3. Apply `supabase/migrations/002_rls_storage_and_policies.sql`.
4. Configure storage buckets (`avatars`, `portfolio`) and review policies.
5. Adapt server services to Supabase client/service-role or deploy Next.js with Postgres adapter.
6. Configure environment variables and secrets in deployment platform/GitHub.

## Documentation

- `docs/SETUP.md` - setup details
- `docs/DEPLOYMENT.md` - deployment/CI notes
- `docs/SECURITY.md` - security controls and checklist

## Known limitations / external blockers

- **Supabase live provisioning not performed**: no Supabase credentials/project access in environment; SQL migrations and RLS policies are included.
- **Android local build not executed in Termux**: Android SDK/Gradle not installed locally; CI workflow is configured for debug APK artifact generation.
- **Release signing unavailable**: no signing keystore/secrets provided; debug APK path is supported.
- **Email delivery**: development outbox/webhook abstraction exists; production SMTP/provider credentials must be configured externally.
- **Custom auth vs Supabase Auth**: current runtime uses custom session auth. Supabase Auth integration requires external Supabase project configuration and adapter work.

## License / compliance

Follnexa explicitly forbids fake followers, fake likes/comments, automated follow/unfollow, bot engagement, forced engagement exchanges, Instagram password collection, unauthorized Instagram automation, and circumvention of Meta restrictions. The platform is for legitimate digital services only.
