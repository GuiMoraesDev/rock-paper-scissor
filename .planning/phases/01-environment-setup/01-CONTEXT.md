# Phase 1: Environment Setup - Context

**Gathered:** 2026-04-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 1 delivers two purely additive environment prerequisites — nothing in the running game logic changes:

1. **INFRA-04** — Replace `crypto.randomBytes(32)` in `playerToken.service.ts` with a stable `PLAYER_TOKEN_SECRET` env var so tokens survive server restarts. Update `.env.example` to document it.
2. **INFRA-06** — Add a `docker-compose.yml` so a local Redis instance starts with `docker compose up` — no manual Redis installation required.

No existing game logic is altered. All changes are additive.

</domain>

<decisions>
## Implementation Decisions

### Token Secret Format
- **D-01:** `PLAYER_TOKEN_SECRET` is stored as a **hex string** (64 characters = 32 bytes). Developer generates it with `openssl rand -hex 32`.
- **D-02:** The service decodes the env var with `Buffer.from(process.env.PLAYER_TOKEN_SECRET, 'hex')` before using it as the HMAC key — replaces the current `crypto.randomBytes(32)` Buffer.

### Startup Validation
- **D-03:** If `PLAYER_TOKEN_SECRET` is **not set**, throw at **module load time** (when the module is first imported) — the server must not start without the secret. Error message: `"PLAYER_TOKEN_SECRET env var is not set"`.
- **D-04:** If `PLAYER_TOKEN_SECRET` is set but **not exactly 64 hex characters**, throw at module load time with a descriptive error. This prevents weak keys from shortened secrets.

### Claude's Discretion
- Docker Compose configuration details (Redis image version, container name, port mapping, named volume vs ephemeral) — standard local-dev sidecar setup, Claude decides.
- Whether to include `REDIS_URL` in `.env.example` — safe to add alongside `PLAYER_TOKEN_SECRET` since Phase 2 will need it.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Token Service (target file)
- `src/server/services/playerToken.service.ts` — Current implementation using `crypto.randomBytes(32)`. Line 7 is the `SERVER_SECRET` declaration that must be replaced.

### Environment Config
- `.env.example` — Must be updated with `PLAYER_TOKEN_SECRET` (hex, 64 chars) and `REDIS_URL` entries.

No external specs — requirements fully captured in decisions above.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `node:crypto` — already imported in `playerToken.service.ts`; `Buffer.from(hex, 'hex')` is the only change needed to the secret derivation.

### Established Patterns
- `.env.example` uses plain `KEY=value` format with a single existing entry (`NEXT_PUBLIC_SERVER_URL`). New entries follow the same style.
- No `docker-compose.yml` exists — this is a net-new file.

### Integration Points
- `src/server/services/playerToken.service.ts:7` — `const SERVER_SECRET = crypto.randomBytes(32)` is the exact line to replace.
- `.env.example` at project root — add `PLAYER_TOKEN_SECRET` and `REDIS_URL`.

</code_context>

<specifics>
## Specific Ideas

- The throw-at-module-load pattern means the validation runs once at import time, before any request is handled — clean and fail-fast.
- `.env.example` entry should include the generation command as a comment: `# openssl rand -hex 32`

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-environment-setup*
*Context gathered: 2026-04-23*
