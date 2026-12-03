# Setup

## Requirements

- Node.js >= 22.5
- npm workspaces (single root install)
- SQLite (via `node:sqlite`, no extra driver needed)

## Install and run

```bash
git clone <repo> follnexa
cd follnexa
npm ci
cp .env.example .env
npm run dev
```

The app listens on the port defined by the Next.js runtime (default 3000).

## Database

Migrations live in `apps/web/db/migrations` and are applied automatically on first boot via `node:sqlite`.

```bash
npm run db:check --workspace @follnexa/web   # verify migration state
npm run db:seed --workspace @follnexa/web    # seed demo data
```

## Environment variables

See `.env.example`. Summary:

| Variable | Purpose |
| --- | --- |
| `FOLLNEXA_DB_PATH` | SQLite database file |
| `FOLLNEXA_MIGRATIONS_DIR` | Migrations directory |
| `FOLLNEXA_SKIP_SEED` | Skip seed on boot |
| `FOLLNEXA_APP_URL` | Public app URL (emails, links) |
| `FOLLNEXA_DEV_EMAILS` | Store dev outbox instead of sending |
| `FOLLNEXA_EMAIL_WEBHOOK_URL` / `..._SECRET` | Optional transactional email webhook |
| `FOLLNEXA_UPLOAD_DIR` | Avatar / file uploads directory |

## Tests

```bash
npm test
```

## Quality gates

```bash
npm run lint
npm run typecheck
npm run build
```

## Android client

The Android shell reads the API base URL from the `apiBaseUrl` Gradle property (defaults to `http://10.0.2.2:3000`, the Android emulator alias for `localhost`).
