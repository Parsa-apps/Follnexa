# Follnexa

**Grow Together. Create More.**

Follnexa (فالنکسا) is a legitimate creator-growth and digital-services marketplace. It connects content creators, small businesses, social-media managers, designers and customers who buy real digital work.

Parsa Apps · Autonomous delivery mission: `FOLLNEXA_MISSION.md`

## Current status

- **Web app**: Next.js 16 (App Router, React 19, TypeScript, Tailwind, `node:sqlite` database, Zod validation, server actions.
- **Core domain**: `@follnexa/core` — points economy, orders/escrow, referrals, validation and content ideas.
- **Android shell**: Kotlin + Jetpack Compose + Retrofit/OkHttp + DataStore, talking to the same API base URL.
- **Database**: SQLite migrations in `apps/web/db/migrations`, audited in `apps/web/db`.

## Quick start (web)

```bash
cd follnexa
npm ci
cp .env.example .env
npm run dev --workspace @follnexa/web   # then visit http://localhost:3000
```

Database bootstrap:

```bash
npm run db:check --workspace @follnexa/web
npm run db:seed --workspace @follnexa/web
```

Quality gates:

```bash
npm run lint        # static audit (no fake engagement / credential harvesting / secret patterns)
npm run typecheck   # @follnexa/core + @follnexa/web
npm test            # core + web unit tests
npm run build       # production build
```

## Repository layout

```
follnexa/
├── apps/
│   ├── web/        # Next.js application (App Router, API routes, server services)
│   └── android/     # Kotlin / Compose client shell
├── packages/
│   └── core/        # Shared domain types, rules and tests
├── db/migrations/   # SQLite schema migrations (applied at runtime)
├── .github/workflows/  # Web CI + Android debug APK pipeline
└── docs/            # Setup, security and deployment notes
```

## Security notes

- Session cookies are `SameSite=Lax` and every mutating API route enforces same-origin checks.
- Admin authorization is enforced server-side; admin UI hides nav only for UX.
- Points balances are server-controlled; users cannot self-adjust.
- Escrow: buyer funds are held until delivery is accepted; disputes can be refunded or released.
- Never commit real secrets; `.env.example` is the only committed environment template.

## Delivery

- Web CI: `.github/workflows/web-ci.yml` (lint, typecheck, test, build).
- Android: `.github/workflows/android-debug-apk.yml` (debug APK artifact).
- Release signing: not configured in CI yet; debug APK only until signing keys are provided.

## License / legal

The platform forbids fake engagement, bot automation, Instagram password collection and circumvention of platform restrictions. Only legitimate services (strategy, design, video, copywriting, consulting, campaigns) are offered.
