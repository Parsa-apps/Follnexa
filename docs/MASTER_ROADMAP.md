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
| docs/ARCHITECTURE.md | Architecture reference | parsa-docs | Planned |
| docs/SECURITY_AUDIT.md | Security controls audit | parsa-backend | Planned |
| docs/TEST_REPORT.md | Test results summary | parsa-qa | Planned |
| docs/DEFECT_LOG.md | Defect tracking | parsa-qa | Planned |
| docs/ITERATION_HISTORY.md | Iteration log | parsa-commander | Planned |
| docs/RELEASE_REPORT.md | Release notes | parsa-devops | Planned |
| Android P3/P4 fixes | Coroutine consistency, color consistency, defensive null checks | parsa-flutter | Planned |
| API route coverage | Verify all Next.js API handlers match FollnexaApi.kt | parsa-backend | Planned |
| Android UI tests | Compose UI tests for key screens | parsa-qa | Planned |
| Android instrumentation | Espresso tests | parsa-qa | Planned |
| GitHub Actions fix | Review and harden ci.yml, android.yml | parsa-devops | Planned |
| Version bump | Update versionName/versionCode | parsa-devops | Planned |
| Feature branch | `feature/world-class-upgrade` | parsa-commander | Planned |
| Commit | Stage and commit all changes | parsa-commander | Planned |
| Push | Push to remote (requires authorization) | parsa-commander | Blocked — credential |
| Debug APK | Build via GitHub Actions | GitHub Actions | Depends on push |
| Web build | Build and verify Next.js production build | CI | Depends on push |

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