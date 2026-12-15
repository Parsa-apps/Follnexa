# Follnexa — Custom PHP Backend

Standalone API server (PHP 8.3 + MariaDB/MySQL) for authentication, users,
sessions, and password recovery. Deploys on the Parsa Apps Ubuntu server behind
your own domain with HTTPS. No secrets are committed to Git.

See [DEPLOY_UBUNTU.md](./DEPLOY_UBUNTU.md) for generic server setup and
`docs/DEPLOYMENT_AND_TEST_REPORT.md` for the live Parsa Apps deployment.

Live base URL: `https://parsa-apps.ir/` (routes are served under `/api/`).
`router.php` maps every Android `FollnexaApi` path to a handler; see
[ROUTE_COVERAGE.md](./ROUTE_COVERAGE.md). Runtime configuration lives only in
the server-side `.env`; no credential is committed to Git.

## Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/login` | Email/password login → `{ user, token }` |
| POST | `/api/auth/register` | Register → `{ user, token, verification }` |
| POST | `/api/auth/verify-email` | Verify email token |
| POST | `/api/auth/forgot-password` | Send reset link |
| POST | `/api/auth/reset-password` | Reset password from token |
| POST | `/api/auth/logout` | Revoke current session |
| GET | `/api/auth/me` | Authenticated user |
| POST | `/api/auth/change-password` | Change password |
| GET | `/api/auth/health` | Health check |

## Security

- Passwords: `password_hash` (argon2id on PHP 8.3).
- Bearer tokens stored as SHA-256 hashes; only the plaintext token is returned once at login.
- Rate limiting per IP and per email (MariaDB-backed).
- HTTPS required in production; cleartext disabled in Android `networkSecurityConfig`.
- Configuration via environment variables (`.env`, never committed).
