# FOLLNEXA — Recovery and Execution Status

Maintained by Parsa AI Army. All entries must reflect verified evidence only.

## Verified state — 2026-12-04

| Field | Verified value |
| --- | --- |
| Repository | `https://github.com/Parsa-apps/Follnexa.git` |
| Authorized owner | `Parsa-apps` (GitHub API reports `ADMIN`, `push: true` for REST metadata) |
| Local path | `/data/data/com.termux/files/home/follnexa` |
| Branch | `main` |
| Last verified GitHub commit | `18b072e4f42b556a01f34ad3b03df772649c64b8` (`origin/main`, unchanged) |
| Local HEAD | `493a7f4` (`feat(android): add points, referrals, studio, creators, settings screens`) |
| Local position | `main` is 4 commits ahead of `origin/main`, working tree clean at recovery |
| Recovery snapshot | `~/tmp/follnexa-recovery/follnexa-snapshot-20261204-130136.tar.gz` |
| Existing backup | `~/tmp/follnexa-recovery/` — preserved; no reset, clean, checkout, or force-push performed |

## Recovered commits

1. `ec46b83` — snapshot of existing Follnexa web/Android/core workspace (205 files).
2. `3169788` — Android app shell, Supabase RLS/storage policies, consolidated CI workflows.
3. `a4bbeac` — README/docs updates, admin hardening, user self-update RLS migration.
4. `493a7f4` — additional Android Compose screens and navigation (points, referrals, studio, creators, settings).

All four commits exist locally with full history and were preserved. No uncommitted project changes were found in `follnexa` at recovery. Related untracked work under `~/insta-followring` and `~/archive/follnexa-server-actions-attempt` was inspected; the current Follnexa tree is a superset of the useful application code, and no files were deleted or overwritten.

## Specialist recovery

Registered Parsa AI Army specialist definitions were found in `~/parsa-ai-army/.opencode/agents/`: commander, backend, flutter, frontend, qa, devops, docs, research. Session history was read through the OpenCode session API.

- Prior `parsa-backend`, `parsa-flutter`, `parsa-qa`, and `parsa-commander` sessions in the army workspace were audits/demo tasks for **NichMarket**, not Follnexa deliverables; several ended in `failed`/`interrupted` states. No fictional Follnexa deliverables are claimed from them.
- Follnexa implementation work recovered from session history was performed by `build`/`general` agents and is now present in commits `ec46b83`–`493a7f4`.
- Current workstreams use the same specialist roster via the available `general`/`explore` agent types with the registered specialist contracts.

## Verification performed in this recovery

| Check | Result | Evidence |
| --- | --- | --- |
| `git status` | Clean before new documentation work; 4 commits ahead | `git status --short --branch` |
| `npm run lint` | PASS | `Static audit passed: no fake-engagement, credential-harvesting or secret patterns found.` |
| `npm run typecheck` | PASS (core + web) | `tsc --noEmit` completed with no output |
| `npm test` | PASS — 24 tests | core 16/16; web `points` 5/5 and `rate-limit` 3/3 |
| `npm run build` | PASS | Next.js build completed; all routes compiled |
| Android local build | NOT RUN | No JDK/Gradle/Android SDK on this Termux device; APK must be produced by GitHub Actions |
| GitHub push | BLOCKED | See below |

## GitHub synchronization blocker (exact)

`gh auth status` is authenticated as `Parsa-apps`; `gh api repos/Parsa-apps/Follnexa` reports `permissions.push: true` and `viewerPermission: ADMIN`. However every write path through the available fine-grained PAT is denied:

- `git push --dry-run origin main` → `remote: Permission to Parsa-apps/Follnexa.git denied to Parsa-apps.` / HTTP 403.
- `git -c credential.helper='!gh auth git-credential' push --dry-run origin main` → same HTTP 403.
- `gh api -X POST repos/Parsa-apps/Follnexa/git/blobs` → `Resource not accessible by personal access token` (HTTP 403).
- SSH fallback → `git@github.com: Permission denied (publickey)`; no deploy key is registered for this device.

No force-push, branch deletion, history rewrite, or remote overwrite was attempted. The local work is complete and preserved; publishing requires a GitHub credential with repository **Contents: write** (or an authorized SSH deploy key). The token cannot be replaced from this environment without the owner's credentials/authorization.

## Completed milestones

- Repository preservation and recovery snapshot.
- Integration of recovered web, core, Android, migrations, docs, and CI sources into `main` locally.
- Static security audit passed locally.
- TypeScript type checks passed.
- Core and web automated tests passed.
- Web production build passed.
- Recovery log established.

## Pending tasks

- Publish commits `ec46b83`–`493a7f4` and subsequent milestones to `origin/main` after authorized write credentials are available.
- Continue feature completion and hardening from the verified local tree.
- Add tests for uncovered business workflows (admin authorization, order transitions, referral abuse, RLS-sensitive paths).
- Improve Android implementation and CI artifacts; build a debug APK in GitHub Actions once push is possible.
- Verify i18n RTL/LTR in a browser/device where available.
- Final release documentation and known-limitations report.

## Next execution point

Resume from local HEAD `493a7f4` on `main`: finish validation and implementation tasks in the working tree, commit logical milestones, retry a normal (non-forced) push after credentials are fixed, and update this file after every verified milestone.
