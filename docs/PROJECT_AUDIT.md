# FOLLNEXA — Project Audit Report

**Inspection Date**: 2026-12-14  
**Repository**: https://github.com/Parsa-apps/Follnexa  
**Branch**: main  
**Auditor**: parsa-commander (PARSA AI ARMY)  
**Environment**: Termux on Android 12, 2 CPU, ~1.6 GiB RAM available, 18 GiB disk free

## 1. Project Overview

Follnexa is a legitimate creator-growth and digital-services marketplace built by Parsa Apps.

| Layer | Technology | Status |
| --- | --- | --- |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS | Implemented, builds locally |
| Core domain | TypeScript package `@follnexa/core` | Implemented, tested (16 unit tests) |
| Android | Kotlin, Jetpack Compose, Material 3, Retrofit, DataStore | Implemented source, CI build configured |
| Local runtime DB | SQLite (`node:sqlite`) | Implemented, migrations + seed |
| Production DB target | Supabase/PostgreSQL SQL migrations + RLS | SQL artifacts provided; not live-provisioned |
| Auth | Custom server-side sessions + bearer tokens | Implemented |
| Storage | Local upload dir for web runtime; Supabase storage policies provided | Partial/runtime-dependent |

## 2. Android Application Architecture

Package: `com.follnexa.app`

- `data/api/` — Retrofit `FollnexaApi` interface
- `data/model/` — Data classes mirroring server JSON
- `data/repository/` — `FollnexaRepository` (API wrapper, 40+ suspend functions)
- `data/session/` — `TokenStore` (EncryptedSharedPreferences AES256_GCM), `SessionManager`
- `data/prefs/` — `AppPreferences` (DataStore)
- `ui/theme/` — `Theme.kt` (light/dark color schemes, typography)
- `ui/screens/` — 17 screen composables
- `ui/viewmodel/` — `AppViewModel`, `UiState`
- `FollnexaRoot.kt` — Navigation graph with auth check
- `FollnexaApp.kt`, `MainActivity.kt`

## 3. Web Application Architecture

- Next.js 16 App Router (`apps/web/src/app/`)
- API routes under `(auth)`, `(app)`, `admin/`
- Shared domain via `@follnexa/core`
- SQLite runtime with migrations in `apps/web/db/migrations`
- Admin dashboard: users, services, orders, campaigns, points, transactions, referrals, audit, security, settings
- Persian RTL + English LTR support
- Zod server-side validation
- Server-side sessions + bearer tokens

## 4. Supabase / PostgreSQL Artifacts

- `supabase/migrations/001_follnexa_core.sql` — core schema
- `supabase/migrations/002_rls_storage_and_policies.sql` — RLS policies, storage buckets/policies, updated_at triggers, admin helper
- `supabase/migrations/003_harden_user_self_update.sql` — user self-update hardening

## 5. CI/CD (`.github/workflows`)

- `ci.yml` — install, lint, typecheck, test, web build, artifact upload
- `android.yml` — debug APK build, artifact upload, optional signed release APK
- `test.yml` — minimal dispatch test

## 6. Security Model

- Passwords hashed with bcrypt
- Session tokens stored server-side as hashes; Android stores bearer token in EncryptedSharedPreferences
- Same-origin checks and rate limiting in web API layer
- Server-side validation with Zod and service-layer checks
- Points balances server-controlled; transactions recorded in ledger
- Admin authorization enforced server-side
- No fake followers/likes/bot engagement/Instagram password collection/unauthorized automation
- `.env.example` provided; no real secrets committed

## 7. Identified Issues and Technical Debt

### 7.1 Android (P1/P2 — already fixed in local tree)

| ID | File | Defect | Status |
| --- | --- | --- | --- |
| P1-001 | ProfileScreen.kt | `.onSuccess` on `Result` type | Fixed → `.fold()` |
| P1-002 | PointsScreen.kt | `LazyColumn.item` misuse for back button | Fixed → moved outside LazyColumn |
| P2-001 | SettingsScreen.kt | `GlobalScope.launch` for repository coroutine | Fixed → `viewModelScope` |

### 7.2 Remaining (P3/P4)

| ID | Area | Defect | Status |
| --- | --- | --- | --- |
| P3-001 | Multiple screens | `rememberCoroutineScope()` inconsistency | Under review |
| P4-001 | Theme.kt | Brand colors inconsistent usage | Aesthetic |
| P4-002 | DashboardScreen.kt | `FollnexaErrorState` placeholder, no retry | Minor UX |
| P4-003 | Multiple screens | `!!` operator on potentially null `error` | Code quality |

### 7.3 Test Coverage Gaps

- No automated UI tests for Jetpack Compose Android screens
- No Espresso/UI Automator tests for Android
- No integration tests connecting Android → Web backend
- Web API error state testing limited to rate-limit test
- No cross-platform state consistency tests

## 8. External Blockers

1. **No Android SDK installed** in Termux — debug APK must be built on GitHub Actions runners
2. **No Supabase project** — SQL migrations provided but not live-provisioned
3. **No signing keystore** — debug APK producible, release APK requires external secrets
4. **No SMTP/email provider** — development outbox pattern exists
5. **GitHub push blocked** — current PAT lacks `contents: write`; HTTP 403 on push

## 9. Recommendations

1. Complete remaining P3/P4 code-quality fixes
2. Add Compose UI tests and Android instrumentation tests
3. Verify all Next.js API route handlers exist and match `FollnexaApi.kt`
4. Run 3+ improvement iterations per mission cycle
5. Generate debug APK via GitHub Actions after authorized push
6. Create all required `docs/` delivery files (see MASTER_ROADMAP.md)
7. Resolve GitHub credential issue to enable publishing