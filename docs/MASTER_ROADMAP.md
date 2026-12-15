# FOLLNEXA — Master Roadmap

**Brand**: FOLLNEXA  
**Company**: PARSA APPS  
**Owner**: Farshad Parsa  
**Android package**: com.follnexa.app  
**Mission**: Convert FOLLNEXA into a professional, modern, secure, fast, scalable, globally competitive platform.

## Phase 1 — Foundation & Audit (COMPLETED)

- [x] Repository inspection: git history, branches, structure, docs, dependencies
- [x] Critical defect fixes: ProfileScreen `.fold()`, PointsScreen LazyColumn, SettingsScreen `viewModelScope`
- [x] Documentation baseline: AUDIT_REPORT, DEFECT_LOG, TEST_MATRIX, ITERATION_HISTORY, FINAL_DELIVERY
- [x] CI/CD workflows: ci.yml, android.yml, test.yml
- [x] Unit tests: 16 core + 8 web passing; typecheck and lint passing

## Phase 2 — World-Class Upgrade (IN PROGRESS)

| Item | Description | Owner | Status |
| --- | --- | --- | --- |
| docs/PROJECT_AUDIT.md | Technical audit report | parsa-commander | Done |
| docs/MASTER_ROADMAP.md | This roadmap | parsa-commander | Done |
| docs/ARCHITECTURE.md | Architecture reference | parsa-docs | Done |
| docs/SECURITY_AUDIT.md | Security controls audit | parsa-backend | Done |
| docs/TEST_REPORT.md | Test results summary | parsa-qa | Done |
| docs/DEFECT_LOG.md | Defect tracking | parsa-qa | Done |
| docs/ITERATION_HISTORY.md | Iteration log | parsa-commander | Done |
| docs/RELEASE_REPORT.md | Release notes | parsa-devops | Done |
| Android P3/P4 fixes | Coroutine consistency, color consistency, defensive null checks | parsa-flutter | Done |
| API route coverage | Verify all Next.js API handlers match FollnexaApi.kt | parsa-backend | Done |
| Security fix | Remove hardcoded credentials from seed.ts; env vars + guard | parsa-commander | Done |
| Android UI tests | Compose UI tests for key screens | parsa-qa | In progress |
| Android instrumentation | Espresso tests | parsa-qa | Planned |
| GitHub Actions fix | Diagnose android.yml build failure; harden CI/CD | parsa-devops | Done — `workflow_dispatch` works on feature branches; debug APK build succeeded |
| Version bump | Update versionName/versionCode | parsa-devops | Done — 1.1.0 / versionCode 2 |
| Feature branch | `feature/world-class-upgrade` | parsa-commander | Done |
| Commit | Stage and commit all changes | parsa-commander | Done (latest commit `65d20bc`) |
| Push | Push to remote (ssh github-follnexa) | parsa-commander | Done — pushed to origin |
| Debug APK | Build via GitHub Actions | GitHub Actions | Done — artifact `follnexa-debug-apk`, 18,789,660 bytes, sha256 `4ca85fc3...` (run 49440047951, commit `65d20bc`; expires 2027-01-14) |
| Web build | Build and verify Next.js production build | CI | Done — passing (run 49438434729) |
| Custom PHP backend | PHP 8.3 + MariaDB API on Parsa Apps Ubuntu server | parsa-backend | Done — deployed at `https://parsa-apps.ir/api/`, 19 tables, all 39 Android paths covered |
| Supabase removal | No runtime dependency on Supabase | parsa-commander | Done — no references in Android/web/PHP runtime source |
| Theme contrast | WCAG AA in light/dark, system bars, splash | parsa-flutter | Done — 34 pairs verified, min 3.42:1 |
| Password reset deep link | Open in-app reset screen from API link | parsa-commander | Done — `https://parsa-apps.ir/reset-password?token=...` |
| Real API URL in APK | CI injects `apiBaseUrl` | parsa-devops | Done — repo variable set, run `49458070578` success |
| Live smoke test | Register/login/logout/reset request/session/features | parsa-commander | Done — see `docs/DEPLOYMENT_AND_TEST_REPORT.md` |

## Phase 3 — Hardening & Release (PLANNED)

- [ ] Complete 5+ improvement iterations (analyze → plan → implement → test → analyze failures → fix → retest → QA review)
- [ ] Add admin authorization, order transition, referral abuse, RLS-sensitive path tests
- [ ] Improve Android implementation and CI artifacts
- [ ] Verify i18n RTL/LTR in browser/device
- [ ] Final release documentation and known-limitations report
- [ ] Release APK (requires signing keystore secrets)

## Success Criteria

- Complete project audit
- Real Android and web upgrade
- Required features completed
- Identified defects fixed
- Automated tests passing
- Security review completed
- Successful APK build (GitHub Actions)
- Accurate test status report
- Delivered documentation
- Commit and push status documented