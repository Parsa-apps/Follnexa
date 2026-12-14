# FOLLNEXA — Security Audit

**Auditor**: parsa-commander / parsa-backend  
**Date**: 2026-12-14  
**Scope**: Web API, Android client, core domain, Supabase migrations

## 1. Authentication & Sessions

| Control | Implementation | Status |
| --- | --- | --- |
| Password hashing | bcrypt | ✅ |
| Session tokens | Server-side hashes + bearer tokens | ✅ |
| Android token storage | EncryptedSharedPreferences (AES256_GCM) | ✅ |
| Session restore | SessionManager with expiry/revocation | ✅ |
| Logout | Clears local token + attempts server revoke | ✅ |

## 2. Input Validation

| Control | Implementation | Status |
| --- | --- | --- |
| Server-side validation | Zod schemas on API routes | ✅ |
| Service-layer checks | Additional business-rule validation | ✅ |
| Android form validation | Email format, password min length, required fields | ✅ |

## 3. Access Control

| Control | Implementation | Status |
| --- | --- | --- |
| Admin authorization | Server-side enforcement on admin routes | ✅ |
| Row Level Security | Supabase RLS policies in migrations | ✅ (SQL artifact) |
| Same-origin checks | Web API layer | ✅ |
| Rate limiting | Web API layer | ✅ |

## 4. Data Protection

| Control | Implementation | Status |
| --- | --- | --- |
| Secrets management | `.env.example` only; real secrets in CI secrets | ✅ |
| No secrets in Git | Verified — no `.env`, keys, or tokens committed | ✅ |
| User data consent | No collection without consent per mission ethics | ✅ |
| PII exposure prevention | Server-side filtering; no client over-fetch | ✅ |

## 5. Platform Compliance

| Requirement | Status |
| --- | --- |
| No fake followers/likes | ✅ Forbidden by policy |
| No Instagram password collection | ✅ Forbidden by policy |
| No unauthorized Instagram automation | ✅ Forbidden by policy |
| No circumvention of Meta restrictions | ✅ Forbidden by policy |
| Official API usage only | ✅ Required by mission |

## 6. Findings

### Resolved (P1/P2)

- ProfileScreen.kt: `.onSuccess` → `.fold()` for safe Result handling
- PointsScreen.kt: LazyColumn item misuse → back button moved outside list
- SettingsScreen.kt: `GlobalScope.launch` → `viewModelScope`

### Open (P3/P4)

- P3-001: Coroutine scope inconsistency across screens (`rememberCoroutineScope` vs `viewModelScope`)
- P4-001: Brand color (Teal/Emerald/Gold) inconsistent usage
- P4-002: `FollnexaErrorState` placeholder without retry
- P4-003: `!!` operator on potentially nullable `error`

### External Dependencies (not fixable locally)

- Supabase live project not provisioned — SQL migrations ready but not applied to live DB
- No signing keystore — release APK requires `ANDROID_KEYSTORE_BASE64` etc.
- No SMTP provider — development outbox only
- GitHub push blocked — PAT lacks `contents: write` permission

## 7. Recommendations

1. Resolve P3-001 coroutine consistency
2. Add Compose UI tests for auth and profile screens
3. Provision Supabase project and apply migrations
4. Configure GitHub secrets for signing and email
5. Resolve GitHub credential for push access