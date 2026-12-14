# FOLLNEXA — Architecture Reference

**Brand**: FOLLNEXA  
**Package**: com.follnexa.app  
**Version**: 1.0.0

## 1. High-Level Architecture

```
Client Layer (Android + Web)  ← HTTPS →  API Layer (Next.js routes)  ← →  Data Layer (SQLite local / Supabase Postgres)
```

### Client Layer

**Android** (`apps/android/`):
- Kotlin + Jetpack Compose + Material 3
- MVVM-oriented: Repository → ViewModel → UI
- `TokenStore`: EncryptedSharedPreferences (AES256_GCM)
- `SessionManager`: login, register, logout, session restore
- `ApiClient`: Retrofit + OkHttp with auth interceptor and logging
- `FollnexaRepository`: 40+ suspend functions wrapping the API
- `FollnexaRoot`: Navigation graph with auth-check guard
- 17 screens: Splash, Onboarding, Login, Register, Dashboard, Marketplace, Service Detail, Orders, Campaigns, Notifications, Profile, Settings, Creators, Studio, Referrals, Points, etc.

**Web** (`apps/web/`):
- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS
- Persian RTL + English LTR
- App Router route groups: `(auth)`, `(app)`, `admin/`
- Server-side API routes: auth, services, orders, campaigns, creators, profile, notifications, health
- Zod validation on server
- Server-side sessions + bearer tokens for API/Android clients

### Core Domain (`packages/core/`)

Shared TypeScript types and business rules:
- Service categories, order statuses, campaign statuses
- Ledger types, referral types, admin stats interfaces
- Points, orders/escrow, referrals, validation, content-ideas logic
- 16 unit tests (Vitest)

### Data Layer

**Local runtime** (Next.js + SQLite):
- Migrations in `apps/web/db/migrations`
- Bootstrap + seed scripts
- File-based uploads under `data/uploads/`

**Production target** (Supabase / PostgreSQL):
- `001_follnexa_core.sql`: core schema
- `002_rls_storage_and_policies.sql`: RLS policies, storage buckets/policies, updated_at triggers, admin helper
- `003_harden_user_self_update.sql`: user self-update hardening

## 2. Security Model

- Passwords: bcrypt hashing
- Sessions: server-side token hashes; Android bearer token in EncryptedSharedPreferences
- API: same-origin checks, rate limiting
- Validation: Zod (server-side) + service-layer checks
- Points: server-controlled balances, ledger transactions
- Admin: server-side authorization enforcement
- Compliance: no fake followers/likes, no Instagram password collection, no unauthorized automation
- Secrets: `.env.example` only; real values never committed

## 3. CI/CD

- `.github/workflows/ci.yml`: Node 22, npm ci, lint, typecheck, test, web build, artifact upload
- `.github/workflows/android.yml`: Java 17, Gradle, debug APK assemble, artifact upload
- `.github/workflows/test.yml`: manual dispatch test
- Builds run on GitHub Actions (ubuntu-latest); no local Android/Java builds permitted on this device

## 4. Directory Layout

```
Follnexa/
├── .github/workflows/      # CI/CD (ci.yml, android.yml, test.yml)
├── apps/
│   ├── android/            # Kotlin + Compose native app
│   └── web/                # Next.js 16 web app (+ API routes, SQLite DB)
├── packages/
│   └── core/               # Shared TypeScript domain logic
├── supabase/migrations/    # PostgreSQL/Supabase SQL migrations
├── docs/                   # Project documentation
├── package.json            # Root workspace (npm workspaces)
└── .env.example            # Environment template (no secrets)