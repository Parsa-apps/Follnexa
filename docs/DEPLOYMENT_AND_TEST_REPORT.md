# Follnexa — Deployment and Verification Report (2026-12-15)

Scope: replace Supabase-dependent runtime paths with a standalone PHP 8.3 +
MariaDB API on the Parsa Apps Ubuntu server, repair authentication end to end,
standardise light/dark contrast, and produce a real installable APK.

## 1. Infrastructure (verified read-only before any change)

| Item | Verified value / evidence |
|---|---|
| Host | `ferdowsi-test`, x86_64, public IP `94.183.214.31` |
| Runtime | PHP 8.3.6 CLI/FPM, nginx 1.24.0, MariaDB active |
| Domain in use | `parsa-apps.ir` → `94.183.214.31`, Let's Encrypt TLS valid |
| Unused domain | `api.parsa-apps.ir` → `89.32.248.117` (different host, LiteSpeed) — deliberately not used |
| Existing data | `parsa_core` had **0 tables**; user `parsa_api` and the marketing site were left untouched |
| New database | `follnexa`, dedicated user, credentials generated on the server and stored only in `/var/www/parsa-apps/follnexa/.env` (root:www-data, mode 640) |
| Migration result | 19 tables after applying `001_schema.sql` then additive `002_marketplace.sql` |
| Nginx | `/etc/nginx/snippets/follnexa-api.conf` included in the existing HTTPS vhost; previous config backed up as `/etc/nginx/sites-available/parsa-apps.bak-20261215034257`; `nginx -t` passed |

API base URL: `https://parsa-apps.ir/` (Android paths resolve to `/api/...`).
No credential value is stored in Git. `api.parsa-apps.ir` was not modified.

## 2. Backend

- 42 PHP files; `find backend/php -name '*.php' | xargs -n1 php -l` → no syntax errors and no warnings.
- `router.php` + `public/api/index.php` dispatch all 39 paths declared in `ApiService.kt`;
  the complete mapping is in `backend/php/ROUTE_COVERAGE.md`.
- Fixed fatal defects in the earlier auth code: uninitialised `$db`,
  `execute()->fetch()` patterns, missing `schema_migrations` table, and
  incorrect `require_once` paths in three top-level handlers.
- Passwords: `password_hash`/`password_verify` (argon2id where available).
  Bearer tokens stored as SHA-256 hashes only, with session expiry and revocation.
- Rate limiting, notification preferences, points ledger with idempotency key,
  order state machine (10% platform fee), campaigns, content, sessions and
  profile endpoints are implemented against MariaDB.
- `grep -Rni supabase apps/android/app/src apps/web/src backend/php` → no matches.
  The legacy `supabase/migrations/` directory is retained as history but is not
  referenced by any runtime path.

## 3. Android

- `API_BASE_URL` is injected at build time with `-PapiBaseUrl`. CI refuses to
  build when no value is supplied, so the old `http://10.0.2.2:3000` emulator
  default cannot reach a production APK again.
- Repository variable `FOLLNEXA_API_BASE_URL=https://parsa-apps.ir` was set;
  `workflow_dispatch` also accepts an `api_base_url` override and masks the value.
- Theme: light primary darkened to `#047857` (5.24:1 on background), outline
  changed to `#64748B` (3.75–4.76:1), dark chip label `#5EEAD4`, explicit
  `values-night/themes.xml`, and runtime status/navigation bar icon contrast
  derived from the resolved theme. A JVM contrast test guards 34 role pairs;
  locally computed minimum ratio = 3.42:1, all pairs pass their threshold.
- Password-reset deep link `https://parsa-apps.ir/reset-password?token=...`
  opens the in-app `ResetPasswordScreen` via an intent filter and `onNewIntent`.

## 4. Live API smoke test (real MariaDB, temporary account)

Script run against `https://parsa-apps.ir/api` with a temporary account.

| Case | Result |
|---|---|
| POST auth/register | ok, user + token returned |
| POST auth/register (duplicate email) | `error.code = email_taken` |
| POST auth/login (wrong password) | `error.code = invalid_credentials` |
| POST auth/login (correct) | ok, token returned |
| GET auth/me | ok, `{user, unreadNotifications}` |
| GET profile / points / referrals / notifications / notification-preferences | ok |
| GET services / orders / creators / campaigns / sessions / content / health | ok |
| PATCH profile | ok, name updated |
| POST studio/ideas | ok, 3 ideas |
| POST content → PATCH → DELETE | ok, item published then archived |
| POST auth/forgot-password | ok |
| POST auth/logout | ok |
| GET auth/me with revoked token | `error.code = auth_required` |

Three endpoints initially returned HTTP 500 because of a wrong `require_once`
path; the raw nginx error log identified it, the files were fixed and resynced,
and all three then returned the documented JSON. Temporary accounts were
deleted afterwards: `SELECT COUNT(*) FROM users` → `0`.

## 5. GitHub Actions / APK

| Item | Evidence |
|---|---|
| Commit | `de9eafc` on `feature/world-class-upgrade`, pushed to origin |
| Workflow run | `49458070578` (`workflow_dispatch`, ref `feature/world-class-upgrade`), conclusion `success` |
| URL verification | Workflow step "Verify API base URL compiled into BuildConfig" passed |
| Artifact | `follnexa-debug-apk`, 19,504,017 bytes extracted |
| SHA-256 | `dac983d46db665e27f23437dc48ad72cdd38148f723752e827dc9a07c0b56796` |
| Checksum check | `sha256sum -c SHA256SUMS.txt` → `app-debug.apk: OK` |
| Run URL | https://github.com/Parsa-apps/Follnexa/actions/runs/49458070578 |

## 6. Known limitations

- No on-device install/interaction was performed by the commander; real-device
  verification is still required from the user.
- No SMTP credentials were configured, so password-reset and verification
  emails are stored in the server outbox rather than delivered. The reset API
  and in-app deep link were verified with API responses, not email delivery.
- Debug signing only; a release keystore is required for a production-signed APK.
- `ColorContrastTest` is authored but is not executed by the Android workflow
  in this iteration; ratios were independently computed with a local script.
- The push-triggered workflow run was cancelled by concurrency because the
  manual dispatch with the real API URL superseded it.
- Email-verification deep link is not implemented; registration works without it.

## 7. Commands used for verification

```bash
find backend/php -name '*.php' -print0 | xargs -0 -n1 php -l
grep -Rni supabase apps/android/app/src apps/web/src backend/php
curl -sS https://parsa-apps.ir/api/health
gh variable set FOLLNEXA_API_BASE_URL --body https://parsa-apps.ir --repo Parsa-apps/Follnexa
gh workflow run android.yml --repo Parsa-apps/Follnexa \
  --ref feature/world-class-upgrade -f api_base_url=https://parsa-apps.ir
gh run watch 49458070578 --repo Parsa-apps/Follnexa --exit-status
sha256sum -c SHA256SUMS.txt
```
