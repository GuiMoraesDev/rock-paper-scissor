# Phase 1: Environment Setup - Research

**Researched:** 2026-04-23
**Domain:** Node.js environment variable validation, Docker Compose Redis sidecar
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** `PLAYER_TOKEN_SECRET` is stored as a **hex string** (64 characters = 32 bytes). Developer generates it with `openssl rand -hex 32`.
- **D-02:** The service decodes the env var with `Buffer.from(process.env.PLAYER_TOKEN_SECRET, 'hex')` before using it as the HMAC key — replaces the current `crypto.randomBytes(32)` Buffer.
- **D-03:** If `PLAYER_TOKEN_SECRET` is **not set**, throw at **module load time** (when the module is first imported). Error message: `"PLAYER_TOKEN_SECRET env var is not set"`.
- **D-04:** If `PLAYER_TOKEN_SECRET` is set but **not exactly 64 hex characters**, throw at module load time with a descriptive error.

### Claude's Discretion

- Docker Compose configuration details (Redis image version, container name, port mapping, named volume vs ephemeral) — standard local-dev sidecar setup, Claude decides.
- Whether to include `REDIS_URL` in `.env.example` — safe to add alongside `PLAYER_TOKEN_SECRET` since Phase 2 will need it.

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| INFRA-04 | HMAC signing uses a stable `PLAYER_TOKEN_SECRET` env var — tokens survive server restarts | D-01 through D-04 fully specify the implementation; exact line to replace identified at `src/server/services/playerToken.service.ts:6` |
| INFRA-06 | Developer can start a local Redis instance with a single `docker compose up` — no manual Redis installation required | Docker Compose V2 available (v5.1.0), no existing `docker-compose.yml` — net-new file |

</phase_requirements>

---

## Summary

Phase 1 is two additive changes with zero impact on game logic. No library installation is needed — both changes rely on Node.js built-ins (`node:crypto`, `process.env`) and Docker Compose. The scope is tightly bounded by the CONTEXT.md decisions.

The token-secret change is a single-line replacement (`crypto.randomBytes(32)` → `Buffer.from(process.env.PLAYER_TOKEN_SECRET!, 'hex')`) with two guard throws added above it at module load time. The Docker Compose change is a net-new `docker-compose.yml` file with no hooks into existing application code.

The only planner decision left open by CONTEXT.md is Docker Compose configuration details (image version, volume strategy, container name). Recommended defaults are documented below.

**Primary recommendation:** Replace the `SERVER_SECRET` constant in `playerToken.service.ts` with a validated env var read, and create a minimal `docker-compose.yml` for Redis — both are complete independently of each other and have no shared risk surface.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `node:crypto` | built-in (Node 20+) | HMAC signing with stable key | Already imported in target file — no new dependency |
| `redis` (Docker image) | `redis:7-alpine` | Local Redis sidecar | Alpine variant is minimal; v7 is current stable LTS [VERIFIED: hub.docker.com] |

### Supporting

No new npm packages required for this phase. Redis client (`ioredis`) is a Phase 2 concern.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `redis:7-alpine` Docker image | `redis:latest` | `latest` is unpinned — breaks reproducibility on future pulls |
| Named Docker volume | Bind mount or ephemeral (no volume) | Ephemeral is fine for local dev; named volume survives `docker compose down` but game state is in-memory anyway — either works; ephemeral is simpler and sufficient |

**Installation:**

No npm install required. Docker Compose V2 is already available at `docker compose version v5.1.0`. [VERIFIED: `docker compose version` command output]

---

## Architecture Patterns

### Pattern 1: Module-load-time env var validation (fail-fast)

**What:** Validate required env vars at the top of the module before exporting any functions. If validation fails, throw before the module finishes loading — the Next.js server startup will surface the error immediately rather than at first request.

**When to use:** Server-side singletons that depend on a secret that must be present before any request is handled.

**Example:**

```typescript
// Source: Node.js docs — process.env access; pattern confirmed by codebase conventions
const raw = process.env.PLAYER_TOKEN_SECRET;
if (!raw) {
  throw new Error("PLAYER_TOKEN_SECRET env var is not set");
}
if (!/^[0-9a-f]{64}$/i.test(raw)) {
  throw new Error(
    "PLAYER_TOKEN_SECRET must be a 64-character hex string (run: openssl rand -hex 32)",
  );
}
const SERVER_SECRET = Buffer.from(raw, "hex");
```

This replaces line 6 of `src/server/services/playerToken.service.ts` (`const SERVER_SECRET = crypto.randomBytes(32)`). The `crypto` import remains because it is still used by `createHmac`, `timingSafeEqual`, and `randomUUID` on lines 18, 64, and 33 respectively. [VERIFIED: read of source file]

### Pattern 2: Docker Compose Redis sidecar (local dev)

**What:** Minimal `docker-compose.yml` at project root defining a single Redis service with a standard port mapping and ephemeral storage.

**When to use:** Any project that needs a local Redis instance without requiring developers to install Redis natively.

**Recommended configuration:**

```yaml
# Source: Docker Hub redis:7-alpine + Docker Compose V2 spec
services:
  redis:
    image: redis:7-alpine
    container_name: rps-redis
    ports:
      - "6379:6379"
    restart: unless-stopped
```

No named volume is needed because game state is in-memory (Redis is only wired in Phase 2+). Ephemeral storage means the container starts clean each time — appropriate for local dev. [ASSUMED: ephemeral is sufficient for Phase 1 since Redis data is not yet used by application code]

### Pattern 3: `.env.example` documentation entry

**What:** Plain `KEY=value` with a generation-command comment above it, matching the existing style already used for `NEXT_PUBLIC_SERVER_URL`. [VERIFIED: read of `.env.example`]

**Example:**

```bash
# Generate with: openssl rand -hex 32
PLAYER_TOKEN_SECRET=

# Redis connection string (used by Phase 2 Redis client)
REDIS_URL=redis://localhost:6379
```

### Anti-Patterns to Avoid

- **Calling `process.env.PLAYER_TOKEN_SECRET` inside `sign()` or `createPlayerToken()`:** Reading the env var per-call adds overhead and hides errors until first use. Read once at module load.
- **Using `!=` instead of `!`:** TypeScript-wise, `process.env.X` is `string | undefined`. The `!raw` guard correctly catches both `undefined` and empty string `""`.
- **`restart: always` in Docker Compose:** Causes the container to restart even after `docker compose down --remove-orphans` unless explicitly stopped. `unless-stopped` is the correct default for local dev.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Hex validation regex | Custom parser | `/^[0-9a-f]{64}$/i.test(raw)` | One-liner regex is sufficient; no library needed |
| HMAC key derivation | Custom KDF | `Buffer.from(hex, 'hex')` — built-in | Node.js `Buffer` correctly decodes hex to bytes — no third-party needed |
| Docker Redis setup | Native install instructions | `docker-compose.yml` | Reproducible, zero-install-on-host requirement |

**Key insight:** Both INFRA-04 and INFRA-06 are entirely solvable with built-ins and a config file — no new npm dependencies.

---

## Common Pitfalls

### Pitfall 1: Vitest environment lacks `PLAYER_TOKEN_SECRET`

**What goes wrong:** Any unit test that imports `playerToken.service.ts` (directly or transitively) will throw at module load time if the env var is not set — causing all tests in that file to fail with an unrelated error.

**Why it happens:** The module-load-time guard is intentionally fatal. When Vitest imports the module to run tests, the guard runs before any test body.

**How to avoid:** Tests that import `playerToken.service.ts` must set `process.env.PLAYER_TOKEN_SECRET` before the import, or use Vitest's `env` option in a test-specific setup. The simplest approach: add a `beforeAll` that sets the env var, or use `vi.stubEnv`. Since no unit tests for `playerToken.service.ts` exist yet (confirmed by glob — no test files in `src/server/`), this only becomes an issue if tests are added in this phase or a future phase. [VERIFIED: glob of `src/server/**/*.test.ts` returned no results]

**Warning signs:** Vitest output shows `Error: PLAYER_TOKEN_SECRET env var is not set` with no test name — the error appears at collection time, not inside a test case.

### Pitfall 2: `.env.local` not created by developer

**What goes wrong:** Developer clones the repo, runs `npm run dev`, and gets `Error: PLAYER_TOKEN_SECRET env var is not set` with no guidance.

**Why it happens:** `.env.local` is gitignored by Next.js convention and is never committed.

**How to avoid:** The `.env.example` entry must include both the key name and the generation command as a comment. The error message from D-04 should also include the generation command: `"PLAYER_TOKEN_SECRET must be a 64-character hex string (run: openssl rand -hex 32)"`.

### Pitfall 3: `restart: always` in Docker Compose locks container after `docker compose down`

**What goes wrong:** Developer runs `docker compose down` but the container restarts immediately because `restart: always` ignores manual stops.

**Why it happens:** `restart: always` means "restart regardless of exit code or stop signal."

**How to avoid:** Use `restart: unless-stopped`. The container auto-restarts after host reboot but stops cleanly when the developer explicitly stops it.

---

## Code Examples

### Complete replacement block for `playerToken.service.ts` lines 1–6

```typescript
// Source: CONTEXT.md D-01 through D-04; node:crypto already imported on line 1
import crypto from "node:crypto";
// ... other imports unchanged ...

const raw = process.env.PLAYER_TOKEN_SECRET;
if (!raw) {
  throw new Error("PLAYER_TOKEN_SECRET env var is not set");
}
if (!/^[0-9a-f]{64}$/i.test(raw)) {
  throw new Error(
    "PLAYER_TOKEN_SECRET must be a 64-character hex string (run: openssl rand -hex 32)",
  );
}
const SERVER_SECRET = Buffer.from(raw, "hex");
```

The rest of the file is unchanged — `SERVER_SECRET` is still a `Buffer`, so `crypto.createHmac("sha256", SERVER_SECRET)` on line 21 continues to work without modification. [VERIFIED: read of source file — `createHmac` already accepts `Buffer`]

---

## Runtime State Inventory

Not applicable — Phase 1 is greenfield additions (new file, env var validation change). No rename/refactor/migration involved.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Docker | INFRA-06 (`docker-compose.yml`) | Yes | 29.4.1 | — |
| Docker Compose V2 | INFRA-06 (`docker compose up`) | Yes | v5.1.0 | — |
| Node.js `node:crypto` | INFRA-04 (HMAC key) | Yes | built-in (Node 20) | — |

[VERIFIED: `docker --version`, `docker compose version` commands confirmed available on target machine]

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:** None.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.1 |
| Config file | `vitest.config.ts` |
| Quick run command | `npm run test` |
| Full suite command | `npm run test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| INFRA-04 | `PLAYER_TOKEN_SECRET` unset → throws at module load | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | No — Wave 0 |
| INFRA-04 | Invalid hex (< 64 chars) → throws at module load | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | No — Wave 0 |
| INFRA-04 | Valid 64-char hex → token created and verified after "restart" | unit | `npm run test -- src/server/services/playerToken.service.test.ts` | No — Wave 0 |
| INFRA-06 | `docker-compose.yml` parses cleanly | smoke | `docker compose config` (manual) | No — Wave 0 |

**Note on INFRA-06:** Docker Compose startup is a manual smoke test (`docker compose up` and `docker compose down`). No automated test framework covers container startup — this is expected and acceptable.

### Sampling Rate

- **Per task commit:** `npm run test`
- **Per wave merge:** `npm run test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps

- `src/server/services/playerToken.service.test.ts` — covers INFRA-04 validation guard tests. Requires `vi.stubEnv` to set/unset `PLAYER_TOKEN_SECRET` before dynamic import, since the guard runs at module load time.

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes | HMAC-SHA256 token signing with stable key (`node:crypto`) |
| V3 Session Management | No | Tokens are stateless signed payloads; session management unchanged |
| V4 Access Control | No | No role or permission changes in this phase |
| V5 Input Validation | Yes | Hex format validation via regex before `Buffer.from` |
| V6 Cryptography | Yes | `node:crypto` — never hand-roll; 32-byte key (256-bit) is adequate for HMAC-SHA256 |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Weak HMAC key (short secret) | Tampering | D-04 enforces exactly 64 hex chars (32 bytes); throw on shorter input |
| Key material in source code | Information Disclosure | Env var via `.env.local` (gitignored); `.env.example` documents format with empty value |
| Token forgery after secret rotation | Spoofing | All existing tokens invalidate on secret change — acceptable; tokens are short-lived game sessions |
| Timing attack on signature comparison | Spoofing | `crypto.timingSafeEqual` already used in `verifyToken` — unchanged [VERIFIED: source file line 64] |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Ephemeral Docker volume (no named volume) is sufficient for Phase 1 | Architecture Patterns — Pattern 2 | Low: Redis data not used by app in Phase 1; if planner wants persistent volume, add `volumes:` block |

---

## Open Questions

1. **Should `REDIS_URL` also be validated at startup?**
   - What we know: CONTEXT.md says it's Claude's discretion to include `REDIS_URL` in `.env.example`. No code reads `REDIS_URL` yet (Phase 2 concern).
   - What's unclear: Whether to add a startup validation guard for `REDIS_URL` now or leave it for Phase 2.
   - Recommendation: Do not validate `REDIS_URL` at startup in Phase 1. Document it in `.env.example` only. Adding a guard before Phase 2's Redis client exists would throw unnecessarily if a developer hasn't set it yet.

---

## Sources

### Primary (HIGH confidence)

- Read of `src/server/services/playerToken.service.ts` — confirmed `SERVER_SECRET` is line 6, `crypto` is already imported, `createHmac` and `timingSafeEqual` are used, no test files exist in `src/server/`
- Read of `.env.example` — confirmed `KEY=value` format with comment style
- `docker --version` and `docker compose version` — confirmed Docker 29.4.1 and Compose V2 v5.1.0 available
- Read of `vitest.config.ts` — confirmed Vitest 4.1.1 setup, jsdom environment, `@` alias

### Secondary (MEDIUM confidence)

- `redis:7-alpine` as standard Redis Docker image — widely used pattern confirmed by Docker Hub [CITED: hub.docker.com/\_/redis]

### Tertiary (LOW confidence)

- None.

---

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — no new npm packages; existing built-ins confirmed via source read
- Architecture: HIGH — exact source line to change identified; Docker availability confirmed
- Pitfalls: HIGH — Vitest module-load issue is a known pattern; confirmed no existing server tests

**Research date:** 2026-04-23
**Valid until:** 2026-05-23 (stable tech — Node.js built-ins and Docker Compose conventions)
