# Follnexa Upgrade Checkpoint

## Resume here

- Date: 2026-12-15.
- VPS project: `/home/ubuntu/workspaces/projects/Follnexa`.
- Authorized branch: `feature/world-class-upgrade`; never change main.
- Baseline commit: `b7bfa78ccf644c520be79c08b57dbf576ce1601a`.
- User reports registration and login now succeed on Huawei nova 11i. Earlier transient network failure was not conclusively diagnosed.
- User requests professional visual and functional upgrades and persistent progress on this VPS.
- This file supersedes the resume instructions in the historical `RECOVERY_STATUS.md`; retain that file as history.

## Approved iteration 1

1. Redesign Android dashboard with compact brand header, actionable points card, real order summary, quick access to Studio/referrals/creators, refresh, service detail navigation, and useful empty states.
2. Upgrade marketplace with debounced search, server category/sort filters, explicit pagination, localized labels, and actionable service cards.
3. Improve bottom navigation labels and selection on detail screens.
4. Commit on the authorized branch, push without force, and build only using GitHub Actions. Record run and artifact links here.

## Rules

- No local Android/Flutter/Gradle/Java builds or package installs.
- No secrets, production data changes, deletions, releases, main changes, or force pushes.
- Do not seed fake services, orders, ratings, points, or recommendations to fill empty screens.
- Maximum one specialist plus commander. Specialist call failed with `Free usage limit reached`; current iteration is implemented directly.
- Saving work on this VPS means repository files and Git commits, not deploying changes to the live API.

## Acceptance

- Dashboard actions navigate to implemented screens; service cards open service details.
- Independent API failures do not replace the whole dashboard or show fabricated zero counts.
- Search uses debounce; category/sort/query changes reset page; retry does not require editing a search field.
- Changed user-visible labels use existing English/Persian string resources where available.
- Android proof requires successful GitHub Actions run ID and APK artifact URL.
- On-device visual/interaction verification remains user-reported until a new APK is tested.

## Evidence log

- Baseline `git status --short --branch`: clean, authorized branch tracks origin.
- Baseline Android run `49462381237`: success; artifact `16843745939`.
- `https://parsa-apps.ir/api/health`: HTTP 200 from commander; user browser also returned ok.
- Implementation saved on VPS: dashboard, marketplace, navigation, cancellation propagation, English resource additions, and app version 1.2.0 (code 3).
- Commander source checks: resource references PASS; all string XML parses PASS; 6 dashboard route declarations PASS; cancellation propagation ordering PASS; search debounce source check PASS. These are static checks, not runtime tests.
- `git diff --check`: PASS.
- Existing Persian resources are reused; new strings currently fall back to English. Full app language preference wiring remains a later task.
- Feature commit: `3983b85e7e94dbaf6194efa285285ce6d3b2e883`, pushed normally to `origin/feature/world-class-upgrade`.
- Android Actions run: `49469724081`, observed `in_progress`; https://github.com/Parsa-apps/Follnexa/actions/runs/49469724081 . Artifact and build success are UNVERIFIED until completion.
- Next action: inspect this run once complete using `gh run view 49469724081 --repo Parsa-apps/Follnexa`; if failure, examine failed logs and fix only evidenced compile/runtime defects. If success, record artifact URL and request on-device dashboard/marketplace regression.
- On-device verification of version 1.2.0: pending. Do not claim these source changes compile until Actions succeeds.

## Later iterations (not implemented yet)

- Orders detail/timeline, campaign discovery, Studio editing, notification UX and profile completion.
- Consistent localization across remaining screens and dynamic accessibility/font-size checks.
- Transport diagnostics that distinguish DNS, timeout and TLS without logging credentials.
- CI unit/widget coverage and on-device regression checklist.

## Continuation commands

```bash
cd /home/ubuntu/workspaces/projects/Follnexa
git status --short --branch
git log -5 --oneline
sed -n '1,240p' docs/UPGRADE_CHECKPOINT.md
gh run list --repo Parsa-apps/Follnexa --workflow android.yml --branch feature/world-class-upgrade --limit 5
```

Do not rely on previous chat history. Read this file and the changed source before continuing.
