# FOLLNEXA Autonomous Development Mission — Audit Report

**Inspection Date**: 2026-12-07  
**Repository**: https://github.com/Parsa-apps/Follnexa  
**Branch**: main  
**Mission**: PARSA_AI_ARMY_PROGRESS2.md  

---

## 1. Project Overview

Follnexa is a creator-growth and digital-services marketplace with:
- **Web app**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Android app**: Kotlin + Jetpack Compose + Material 3
- **Core domain**: Shared Typescript types in `@follnexa/core`
- **Database**: SQLite (local), PostgreSQL/Supabase (production)
- **Auth**: Custom bearer token sessions, encrypted storage on Android

---

## 2. Android Application Architecture

### 2.1 Package Structure
```
apps/android/app/src/main/java/com/follnexa/app/
├─ data/
│   ├─ api/          → Retrofit FollnexaApi interface
│   ├─ model/        → Data classes mirroring server JSON
│   ├─ repository/ → FollnexaRepository (api wrapper)
│   ├─ session/      → TokenStore (EncryptedSharedPreferences), SessionManager
│   └─ prefs/        → AppPreferences (DataStore)
├─ ui/
│   ├─ common/       → FollnexaLoading, FollnexaErrorState, FollnexaEmptyState
│   ├─ theme/        → Theme.kt (light/dark color schemes, typography)
│   ├─ screens/      → 17 screen composables
│   ├─ viewmodel/   → AppViewModel, UiState
│   └─ FollnexaRoot.kt (navigation graph)
├─ FollnexaApp.kt    → Application class
└─ MainActivity.kt   → Activity entry point
```

### 2.2 Key Components Verified

| Component | Status | Notes |
|---|---|---|
| `TokenStore.kt` | ✅ Implemented | EncryptedSharedPreferences with AES256_GCM |
| `SessionManager.kt` | ✅ Implemented | Session restore, login, register, logout |
| `ApiClient.kt` | ✅ Implemented | Retrofit with auth interceptor, logging |
| `FollnexaRepository.kt` | ✅ Implemented | 40+ suspend functions |
| `AppViewModel.kt` | ✅ Implemented | ViewModel with bootstrapping, onboarding |
| `FollnexaRoot.kt` | ✅ Implemented | Navigation graph with auth check |
| `build.gradle.kts` | ✅ Configured | Debug APK workflow set up |
| `AndroidManifest.xml` | ✅ Configured | Network security config, RTL support |

---

## 3. Web Application Architecture

### 3.1 Package Structure
```
apps/web/
├─ (app)/            → Next.js 16 App Router
│   ├─ api/          → API routes (auth, marketplace, etc.)
│   └─ admin/        → Admin dashboard routes
├─ packages/core/    → Shared Typescript types
├─ lib/              → Utilities, validation, DB operations
├─ styles/           → Tailwind configuration
└─ types/            Generated route types
```

### 3.2 Key Components
- **SQLite runtime** with migrations in `apps/web/db/migrations`
- **Admin dashboard**: users, services, orders, campaigns, points, transactions, referrals, audit, security, settings
- **Persian RTL support** throughout UI
- **Zod validation** for server-side validation
- **Server-side sessions** + bearer tokens for API

---

## 4. Core Domain Types (`packages/core`)

- Service categories, order statuses, campaign statuses
- Ledger types, referral types, admin stats interfaces
- 16 unit tests passing (core)

---

## 5. Identified Issues and Technical Debt

### 5.1 Android Screens - Bug Fixes Needed

#### `ProfileScreen.kt` — LaunchedEffect result handling
**Location**: `apps/android/app/src/main/java/com/follnexa/app/ui/screens/ProfileScreen.kt`  
**Issue**: `LaunchedEffect(Unit)` uses `.onSuccess` which is not a standard `kotlin.Result` extension method. The `Result` type from Retrofit uses `.fold()` or `.onSuccess {}` only when using specific extensions.

**Current code** (lines 44-51):
```kotlin
LaunchedEffect(Unit) {
    container.repository.points().onSuccess { points = it.balance }
    container.repository.referrals().onSuccess { refCode = it.code }
}
```

**Fix**: Use `.fold()` pattern:
```kotlin
LaunchedEffect(Unit) {
    container.repository.points().fold(
        onSuccess = { points = it.balance },
        onFailure = { /* handle error */ }
    )
    container.repository.referrals().fold(
        onSuccess = { refCode = it.code },
        onFailure = { /* handle error */ }
    )
}
```

#### `PointsScreen.kt` — Wrong usage of LazyColumn item
**Location**: `apps/android/app/src/main/java/com/follnexa/app/ui/screens/PointsScreen.kt`  
**Issue**: `item { TextButton(onClick = onBack) }` inside a `LazyColumn` is incorrect — `LazyColumn.item` is for lazy-rendered list items, not for a top-level action button. The back button should be part of the first real item or placed above the LazyColumn.

**Fix**: Move the back button outside the LazyColumn or make it a regular component above the list.

#### `SettingsScreen.kt` — GlobalScope usage
**Location**: `apps/android/app/src/main/java/com/follnexa/app/ui/screens/SettingsScreen.kt`  
**Issue**: Uses `GlobalScope.launch` for repository calls, which can cause lifecycle issues. Should use `viewModelScope` or at minimum `LocalLifecycleOwner.currentScope`.

**Current code** (line 77):
```kotlin
GlobalScope.launch {
    container.repository.updateProfile(...)
}
```

**Fix**: Use viewModelScope or scope from the composable context.

---

### 5.2 Web Application Issues

#### Missing API route handlers
Several API routes defined in `FollnexaApi.kt` may not have corresponding Next.js route handlers. Need to verify coverage.

#### SQLite migration compatibility
Migration `003_harden_user_self_update.sql` needs verification against current schema.

---

### 5.3 Code Quality

#### `ApiResult.kt` — Suppress warnings
Some `runCatching` blocks may suppress useful error information. Review error handling paths.

#### `Theme.kt` — Brand colors defined but not all used
Brand Teal, Emerald, Gold defined; usage varies across screens.

#### No `android:allowBackup` clarification
The manifest has `android:allowBackup="false"` which may impact user experience if not intentional.

---

### 5.4 Test Coverage

| Test Type | Files | Tests | Status |
|---|---|---|---|
| Core unit tests | `packages/core/test/core.test.ts` | 16 | ✅ Passing |
| Web unit tests | `apps/web/test/points.test.ts`, `test/rate-limit.test.ts` | 8 | ✅ Passing |
| UI tests | None currently | 0 | ❌ Missing |
| Instrumentation tests | None configured | 0 | ❌ Missing |

---

### 5.5 Build and CI/CD

| Workflow | Status | Notes |
|---|---|---|
| `ci.yml` | ✅ Configured | Lint, typecheck, test, build web |
| `android.yml` | ✅ Configured | Debug APK build, artifact upload |
| Local APK build | ❌ Cannot run | Android SDK not available in Termux environment |
| GitHub Actions APK | ✅ Configured | Will run on ubuntu-latest runners |

---

### 5.6 External Blockers

1. **No Android SDK installed** in Termux — debug APK must be built on GitHub Actions runners
2. **No Supabase project** — SQL migrations provided but not live-provisioned
3. **No signing keystore** — debug APK producible, release APK requires external secrets
4. **No SMTP/email provider** — development outbox pattern exists

---

## 6. Recommendations

1. Fix `ProfileScreen.kt` result handling (`.onSuccess` → `.fold()`)
2. Fix `PointsScreen.kt` LazyColumn item usage (move back button)
3. Fix `SettingsScreen.kt` GlobalScope → viewModelScope
4. Add UI automated tests (Compose UI testing)
5. Verify all API route handlers exist in Next.js
6. Run at least 5 improvement iterations
7. Generate final APK via GitHub Actions
8. Create required documentation files