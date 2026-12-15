# Follnexa PHP API — route coverage

Every path declared in `apps/android/.../data/api/ApiService.kt` is resolved by
`router.php` to a handler below. The Android base URL is the Parsa Apps origin
(`https://parsa-apps.ir/`); paths are therefore served under `/api/*`.

| Android call | PHP handler |
|---|---|
| `POST api/auth/login` | `auth/login.php` |
| `POST api/auth/register` | `auth/register.php` |
| `POST api/auth/logout` | `auth/logout.php` |
| `GET api/auth/me` | `auth/me.php` |
| `POST api/auth/change-password` | `auth/change-password.php` |
| `POST api/auth/forgot-password` | `auth/forgot-password.php` |
| `POST api/auth/reset-password` | `auth/reset-password.php` |
| `POST api/auth/verify-email` | `auth/verify-email.php` |
| `GET api/health` | `auth/health.php` |
| `GET api/services` | `api/services/index.php` |
| `GET api/services/{id}` | `api/services/show.php` |
| `GET api/orders` | `api/orders/dispatch.php` → `api/orders/index.php` |
| `POST api/orders` | `api/orders/dispatch.php` → `api/orders/create.php` |
| `GET api/orders/{id}` | `api/orders/show.php` |
| `POST api/orders/{id}/actions` | `api/orders/actions.php` |
| `GET api/creators` | `api/creators/index.php` |
| `GET api/creators/{id}` | `api/creators/show.php` |
| `GET api/campaigns` | `api/campaigns/index.php` |
| `GET api/campaigns/{id}` | `api/campaigns/show.php` |
| `POST api/campaigns/{id}/actions` | `api/campaigns/actions.php` |
| `GET api/points` | `api/points.php` |
| `GET api/referrals` | `api/referrals.php` |
| `GET api/notifications` | `api/notifications/index.php` |
| `POST api/notifications` | `api/notifications/index.php` |
| `PATCH api/notifications/{id}` | `api/notifications/show.php` |
| `GET api/notification-preferences` | `api/notification-preferences.php` |
| `PATCH api/notification-preferences` | `api/notification-preferences.php` |
| `GET api/profile` | `api/profile/index.php` |
| `PATCH api/profile` | `api/profile/index.php` |
| `POST api/profile/avatar` | `api/profile/avatar.php` |
| `GET api/sessions` | `api/sessions/index.php` |
| `DELETE api/sessions` | `api/sessions/index.php` |
| `DELETE api/sessions/{id}` | `api/sessions/show.php` |
| `GET api/content` | `api/content/index.php` |
| `POST api/content` | `api/content/index.php` |
| `PATCH api/content/{id}` | `api/content/show.php` |
| `DELETE api/content/{id}` | `api/content/show.php` |
| `POST api/studio/ideas` | `api/studio/ideas.php` |

No gaps. Unknown paths return `404 / not_found`; unsupported methods return
`405 / method_not_allowed`. All handlers emit `{ok,data,error{code,message}}`.

## Entry points

- `public/index.php` — when the document root is `backend/php/public`.
- `public/api/index.php` — Parsa Apps deployment: the marketing site owns the
  domain root, Nginx routes `/api/*` to this file.

## Verification

```bash
find backend/php -name '*.php' -print0 | xargs -0 -n1 php -l
grep -oE '@(GET|POST|PATCH|DELETE)\("[^"]+"' \
  apps/android/app/src/main/java/com/follnexa/app/data/api/ApiService.kt | sort -u
```
