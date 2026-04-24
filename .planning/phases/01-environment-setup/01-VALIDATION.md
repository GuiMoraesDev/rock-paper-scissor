---
phase: 1
slug: environment-setup
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-24
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.1 |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npm run test` |
| **Full suite command** | `npm run test` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run test`
- **After every plan wave:** Run `npm run test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 0 | INFRA-04 | — | Creates test stub for PLAYER_TOKEN_SECRET guard | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 1 | INFRA-04 | T-1-01 | Unset PLAYER_TOKEN_SECRET throws at module load | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-03 | 01 | 1 | INFRA-04 | T-1-01 | Invalid hex (<64 chars) throws at module load | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-04 | 01 | 1 | INFRA-04 | — | Valid 64-char hex → token created and verified | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | ❌ W0 | ⬜ pending |
| 1-02-01 | 02 | 1 | INFRA-06 | — | docker-compose.yml parses cleanly | smoke | `docker compose config` (manual) | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/server/services/playerToken.service.test.ts` — stubs for INFRA-04 (unset, invalid hex, valid hex guard cases). Must use `vi.stubEnv` to set/unset `PLAYER_TOKEN_SECRET` before dynamic import (guard runs at module load time).

*Note: No test framework install needed — Vitest 4.1.1 already configured.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| `docker compose up` starts Redis on port 6379 | INFRA-06 | No automated framework covers container startup | Run `docker compose up -d`, then `docker compose ps` (should show redis running), then `docker compose down` |
| Next.js dev server restart does not invalidate tokens | INFRA-04 + INFRA-06 | Requires live server restart cycle | Create a game (captures token), restart `npm run dev`, re-validate the same token via the game flow |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
