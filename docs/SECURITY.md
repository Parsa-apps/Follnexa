# Follnexa Security Notes

## Implemented controls

### Authentication & sessions
- Passwords hashed with bcrypt (`bcryptjs`).
- Session tokens are random, stored hashed server-side.
- Password reset and email verification tokens are time-limited and single-use.
- Android uses bearer token stored in EncryptedSharedPreferences.

### Authorization
- Server-side role checks for admin endpoints/actions.
- Admin UI hiding is not treated as security.
- Session/user status checks block suspended/deleted accounts.

### Input validation
- Zod validation in web API routes/services.
- Parameterized SQL queries via `node:sqlite` prepared statements.
- File upload constraints in avatar/profile upload routes.

### Points/referrals integrity
- Point balances updated server-side only.
- Ledger transactions recorded with idempotency keys where applicable.
- Referral rewards require validation rules; self-referral/abuse checks included in service logic.

### Abuse/rate limiting
- Rate limiting applied to sensitive endpoints.
- Same-origin checks for mutating browser requests.

### Secrets & config
- `.env.example` files only; `.env` ignored.
- No service-role keys or private credentials committed.
- Android release signing uses GitHub secrets; workflow skips if absent.

## Security checklist

| Area | Status | Notes |
|---|---|---|
| Password hashing | Implemented | bcrypt |
| Session handling | Implemented | hashed tokens, revocation |
| Admin server-side authZ | Implemented | API/service checks |
| SQL injection | Mitigated | prepared statements |
| XSS | Partially mitigated | React escaping; continue CSP/hardening for production |
| CSRF | Mitigated for cookie flows | same-origin checks; bearer tokens for Android |
| File upload restrictions | Implemented | avatar upload validation |
| Rate limiting | Implemented | in-memory/DB-backed depending route; review for multi-instance prod |
| RLS policies (Supabase) | Provided | SQL migration artifacts; requires Supabase deployment |
| Secret exposure | Checked by static audit | no secrets committed |

## External requirements

- Production SMTP/email provider credentials.
- Supabase project/keys for Supabase Auth/Storage/Postgres deployment.
- Android signing keystore/secrets for release APK.
- Domain/TLS/hosting configuration for public deployment.
