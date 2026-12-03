# Security

## Authentication

- Email + password auth with bcrypt password hashing and expiring email tokens (verify / reset).
- Session tokens are random, server-side sessions with revocation and expiry.
- Admin routes require an admin role; page-level admin guard returns 404 for non-admins.

## API protections

- All mutating API routes run same-origin checks (`assertSameOrigin`) with `Sec-Fetch-Site` and `Origin` validation.
- Rate limiting on auth and sensitive endpoints (see `apps/web/test/rate-limit.test.ts`).
- Zod validation on every request body.

## Economy integrity

- Points ledger is append-only; balances are derived from transactions.
- Users cannot modify their own balance; admin adjustments write ledger entries with reason.
- Orders hold escrow; funds release only when delivery is accepted; disputes can be refunded or released.

## Platform rules

- No fake followers, fake likes, automated follow/unfollow, bot engagement or forced exchanges.
- No Instagram password collection or restriction circumvention.
- Only legitimate services are offered.

## Operational security events

Administrative actions and security-relevant signals are written to the audit log and security events store.

## Known limitations

- Local-only SQLite storage; no managed database yet.
- Email delivery uses an optional generic webhook; production provider integration pending.
