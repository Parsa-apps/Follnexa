# FOLLNEXA — Defect Log

**Date**: 2026-12-14

## Priority P1 (Critical) — RESOLVED

| ID | File | Defect | Impact | Resolution | Status |
| --- | --- | --- | --- | --- | --- |
| P1-001 | ProfileScreen.kt | `.onSuccess` on `Result` type — non-standard Kotlin API | Compilation failure / runtime error | Replaced with `.fold(onSuccess:, onFailure:)` | ✅ Fixed |
| P1-002 | PointsScreen.kt | `item { TextButton(...) }` inside `LazyColumn` — incorrect usage | Broken UI layout, back button non-functional | Moved back button outside LazyColumn | ✅ Fixed |

## Priority P2 (High) — RESOLVED

| ID | File | Defect | Impact | Resolution | Status |
| --- | --- | --- | --- | --- | --- |
| P2-001 | SettingsScreen.kt | `GlobalScope.launch` for repository coroutine | Lifecycle risk, potential memory leaks | Replaced with `viewModelScope` | ✅ Fixed |
| P2-002 | ProfileScreen.kt | `LaunchedEffect(Unit)` with `.onSuccess` | Compilation error depending on extensions | Replaced with `.fold()` | ✅ Fixed |
| P2-003 | AuthScreens.kt | Login/registration had no client validation and errors were not localized; auth flow broken on first use | User could not log in or register; core features inaccessible | Added Login/Register/ForgotPassword/ResetPassword screens with client-side validation (name, email, password ≥8) and localized server error codes via `errorRes` | ✅ Fixed (Iteration 6) |

## Priority P3 (Medium) — OPEN

| ID | Area | Defect | Impact | Status |
| --- | --- | --- | --- | --- |
| P3-001 | Multiple screens | `rememberCoroutineScope()` inconsistency — mix of `GlobalScope`, `viewModelScope`, raw scopes | Inconsistent coroutine lifecycle management | Fixed — `AppViewModel.kt` documents the convention (`viewModelScope` for session/outlives-composition work, `rememberCoroutineScope()` for user actions); all screens audited and consistent |
| P3-002 | PointsScreen.kt | `LazyColumn.item` for non-list content (title/back) | Reduced readability | Fixed — restructured |

## Priority P4 (Low)

| ID | Area | Defect | Impact | Status |
| --- | --- | --- | --- | --- |
| P4-001 | Theme.kt | Brand colors (Teal, Emerald, Gold) inconsistently used | Visual inconsistency | Resolved — single brand palette in `Theme.kt`; all screens read from `MaterialTheme.colorScheme` |
| P4-002 | DashboardScreen.kt | `FollnexaErrorState` placeholder, no retry functionality | Error state not fully operable | Fixed — `onRetry` wired to `scope.launch { load() }` |
| P4-003 | Multiple screens | `!!` operator on potentially null `error` | NPE risk | Fixed — `ServiceDetailScreen.kt` uses `?: ""` fallback and `data?.let` scoping (commit `dd41874`) |

## Notes

- P1 and P2 defects were fixed in iterations 1 and 2 and are present in the local tree.
- P3/P4 defects resolved in Iteration 6 (theme contrast, auth validation, `!!` removal).
- A standalone PHP 8.3 + MariaDB backend (`backend/php/`) replaces any Supabase dependency
  for registration/login/users/sessions/password recovery. Deploy per `backend/php/DEPLOY_UBUNTU.md`.
- No critical security defects identified. Passwords hashed with argon2id; bearer tokens stored
  as SHA-256 hashes; secrets live only in server environment variables (never in Git).