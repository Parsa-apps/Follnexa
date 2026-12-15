# FOLLNEXA Defect Log

## Priority P1 (Critical) — Reproduced on device/emulator

| ID | File | Defect | Impact | Status |
|---|---|---|---|---|
| P1-001 | ProfileScreen.kt | `.onSuccess` used on `Result` type — does not compile in standard Kotlin/Compose context | Causes compilation failure or runtime error | ✅ Fixed — replaced with `.fold()` |
| P1-002 | PointsScreen.kt | `item { TextButton(onClick = onBack) }` inside `LazyColumn` — incorrect usage, `item` is for lazy list rendering | UI layout broken, back button not functional | ✅ Fixed — moved back button outside LazyColumn |
| P1-003 | backend/php (production deployment) | MariaDB deployed with zero users and no seed script — every first-run login (incl. documented demo accounts) failed with `invalid_credentials` | Complete login failure on fresh installs | ✅ Fixed — added `backend/php/seed.php`, seeded admin@follnexa.app (admin) and sara@follnexa.app (member) on the live deployment, verified via API 2026-12-15 |
| P1-004 | APKs built before commit de9eafc | `BuildConfig.API_BASE_URL` fell back to the Gradle default `http://10.0.2.2:3000` (emulator-only) and `usesCleartextTraffic=false` blocks cleartext | Login AND register fail with network errors on real phones | ✅ Fixed in de9eafc — CI now refuses to build without an explicit `https://` base URL; latest APK (run 49458649275, sha256 7a73ec6c…) verified to contain `https://parsa-apps.ir/`. Users testing older artifacts must install the latest APK |

## Priority P2 (High) — Logic or behavior defect

| ID | File | Defect | Impact | Status |
|---|---|---|---|---|
| P2-001 | SettingsScreen.kt | `GlobalScope.launch` used for repository coroutine — lifecycle unscope risk, potential leaks | App crashes or memory issues on background navigation | ✅ Fixed — replaced with `viewModelScope` |
| P2-002 | ProfileScreen.kt | `LaunchedEffect(Unit)` with `.onSuccess` — non-standard Result API usage | May cause compilation error depending on extensions available | ✅ Fixed — replaced with `.fold()` |
| P2-003 | AuthScreens.kt | Android `validatePassword` checked only length ≥ 8 while the server schema requires a letter + a digit — weak passwords passed client validation and failed server-side with 422, displayed as a generic error | Register feels broken on first run | ✅ Fixed — client rule now mirrors the server; added `error_password_rule` string (en + fa) and a supporting hint on the register field |

## Priority P3 (Medium) — Code quality and consistency

| ID | File | Defect | Impact | Status |
|---|---|---|---|---|
| P3-001 | Multiple screens | `rememberCoroutineScope()` not consistently used — some use `GlobalScope`, others `viewModelScope` | Inconsistent coroutine lifecycle management across codebase | ✅ Partially fixed (SettingsScreen) |
| P3-002 | PointsScreen.kt | `LazyColumn.item` used for non-list content (title/back button) — semantically incorrect | Reduced readability, potential future bugs | ✅ Fixed — restructured Composable |
| P3-003 | AuthScreens.kt | Login/register `onSuccess` comments indicate navigation handled externally — unclear ownership | Navigation flow ambiguity between ViewModel and Root | ⧗ Under review |

## Priority P4 (Low) — Cosmetic and minor issues

| ID | File | Defect | Impact | Status |
|---|---|---|---|---|
| P4-001 | Theme.kt | Brand colors (Teal, Emerald, Gold) defined but inconsistent usage across screens | Visual inconsistency in primary/accent colors | ⧗ Aesthetic, not blocking |
| P4-002 | DashboardScreen.kt | `FollnexaErrorState` called with simple placeholder — no retry functionalty | Error state not fully operable | ⧗ Minor UX issue |
| P4-003 | Multiple screens | Error messages use `!!` operator on potentially null `error` | Risk of NPE, defensive coding needed | ⧗ Code quality improvement |