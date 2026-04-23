# Project Research Summary

**Project:** Rock Paper Scissors — Redis Migration
**Domain:** Real-time multiplayer game state persistence
**Researched:** 2026-04-23
**Confidence:** HIGH

## Executive Summary

This milestone replaces two in-memory `Map` singletons (`games.model.ts`, `playerTokens.model.ts`) with Redis-backed persistence using `ioredis`. The motivation is state survival across server restarts and multi-instance consistency — both impossible with the current in-memory design. The existing route → repository → service → model architecture is preserved intact; only the model layer changes.

The recommended approach is strictly layered: build Redis infrastructure first (`client.ts`, `keys.ts`, `serialize.ts`), fix the `PLAYER_TOKEN_SECRET` env var prerequisite, then migrate services, then repositories. The async propagation that follows from `await`-ing Redis calls touches every service and repository file — but it is mechanical, not risky, if done after the infrastructure is solid.

The single highest-risk element is `submitMove` in `game.repository.ts`. The current in-memory pattern relies on synchronous single-threaded mutation. Under Redis, concurrent move submissions create a read-modify-write race that silently locks the game in `playing` state. A Lua script for atomic conditional move-set must land in the same phase as the repository migration — not deferred.

## Key Findings

### Recommended Stack

`ioredis ^5.x` is the only new runtime dependency — ships built-in TypeScript types; `@types/ioredis` is deprecated and must not be installed. No other packages needed. Run `npm show ioredis version` to confirm the exact latest patch before writing the lockfile.

**Core technologies:**
- `ioredis`: Redis client — mature, full TS types, safe for Next.js API routes
- `globalThis.__redis` singleton: HMR safety — module-level `new Redis()` leaks a connection per hot-reload
- `PLAYER_TOKEN_SECRET` env var: stable HMAC secret — `crypto.randomBytes(32)` at module scope invalidates all tokens on restart

### Expected Features

**Must have (table stakes):**

| Key | Redis Type | Purpose |
|---|---|---|
| `game:{gameId}:meta` | Hash | Status, round, winner, rematch state |
| `game:{gameId}:player:0` / `:1` | Hash | Per-player state; `HINCRBY` for atomic score increment |
| `game:{gameId}:rounds` | List | Ordered append-only round results (JSON per entry) |
| `token:{token}` | Hash | PlayerMeta (gameId, playerIndex, role) |
| `game:{gameId}:tokens` | Set | Reverse index — enables O(1) `findTokenByGameAndPlayer` and `deleteTokensByGame` |
| `game:{gameId}:ai-history` | List | AI move history for hard difficulty (absent = empty) |

TTL strategy: 3600s on active games, 300s on `finished`. Applied to **all keys** in one pipeline on every write — never partially. A `refreshGameTTL` helper must be the first utility written before any repository migration.

**Anti-patterns explicitly prohibited:**
- Single JSON blob for the full `Game` object (god object)
- `SCAN` for token lookup — O(N-keyspace) anti-pattern
- TTL applied only to the metadata key — leaves orphaned split keys

### Architecture Approach

The existing layer contract is fully preserved — routes never touch Redis. The only material changes are in the model and service layers. Three net-new infrastructure files are purely additive (`redis/client.ts`, `redis/keys.ts`, `redis/serialize.ts`); all existing routes, schemas, and client-side code are unchanged.

**Critical behavioral change:** repositories currently rely on live Map references. After migration, every mutation to a local `Game` snapshot must end with `await setGame({ game })`. Missing this call is a silent correctness bug — state is correct for the current request only.

**Major components:**
1. `src/server/redis/client.ts` — ioredis singleton with `globalThis` HMR guard
2. `src/server/redis/keys.ts` — canonical key schema (single source of truth for all key names)
3. `src/server/redis/serialize.ts` — typed serializers/deserializers (Redis returns everything as strings — `"null"` ≠ `null`)

### Critical Pitfalls

1. **ioredis connection leak on HMR** — `new Redis()` at module scope; fix: `globalThis.__redis` singleton in Phase 1
2. **HMAC secret invalidation on restart** — `crypto.randomBytes(32)` at module scope; fix: `PLAYER_TOKEN_SECRET` env var, hard prerequisite before Phase 3
3. **`submitMove` race condition** — concurrent move submissions overwrite each other; fix: Lua script for atomic conditional set in Phase 4
4. **Type mismatch on deserialization** — `"null"` (truthy string) vs `null` breaks `sanitizeGame` and `resolveRound`; fix: `deserializePlayer`/`deserializeGame` with unit tests in Phase 2
5. **Split-key partial TTL expiry** — per-key TTL creates orphan keys on partial failure; fix: all `EXPIRE` in one `pipeline().exec()`, always

## Implications for Roadmap

### Phase 1: Redis Infrastructure
**Rationale:** Everything downstream imports from here. Pure additive — no existing files touched, zero behavior change.
**Delivers:** `redis/client.ts` (HMR-safe singleton), `redis/keys.ts` (key schema), `redis/serialize.ts` (typed codecs with unit tests), `PLAYER_TOKEN_SECRET` env var migration
**Avoids:** Connection leak (Pitfall 1), deserialization type mismatch (Pitfall 4), token invalidation on restart (Pitfall 2)

### Phase 2: game.service.ts migration
**Rationale:** Services own Redis I/O. All 6 functions go async. Validates the key schema and serializers at low risk before repositories are touched.
**Delivers:** `games.model.ts` replaced by Redis Hash/List writes; `refreshGameTTL` helper; `getGameById` using pipeline for split-key read
**Uses:** `redis/client.ts`, `redis/keys.ts`, `redis/serialize.ts`
**Implements:** Split-key game model (meta Hash, player Hashes, rounds List)

### Phase 3: playerToken.service.ts migration
**Rationale:** Simpler than game data; validates token Hash + reverse Set pattern before the wider repository migration.
**Delivers:** Token Hash + `game:{gameId}:tokens` Set reverse index; O(1) `findTokenByGameAndPlayer`; all 9 functions async
**Avoids:** O(n) token scan anti-pattern; enables `deleteTokensByGame` in O(N-players)

### Phase 4: Repository migration
**Rationale:** Widest change by file count but mechanical — add `await`, add `setGame` after mutations. Must include atomic `submitMove`.
**Delivers:** All 5 repositories migrated; `submitMove` atomic Lua script; `executeRematch` using `redis.multi()`
**Avoids:** Silent write-back bug (missing `setGame`), `submitMove` race condition (Pitfall 3)

### Phase 5: TTL wiring and cleanup
**Rationale:** Isolated to the `finished` transition; no risk to the game path.
**Delivers:** `expireGame` on `finished` status (300s TTL on all game keys); atomic `deleteGame` removes all keys; no orphaned keys

### Phase Ordering Rationale

- Infrastructure before services: key schema must be the single source of truth before any key is written
- `PLAYER_TOKEN_SECRET` fix in Phase 1: tokens written in Phase 3 must survive server restarts from day one
- Serializers before model writes: type mismatch bugs are caught by unit tests before any Redis data exists
- `submitMove` Lua script in Phase 4 (not deferred): race condition manifests immediately under concurrent play

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 4:** `submitMove` atomic strategy — Lua `eval` vs `WATCH/MULTI/EXEC`; confirm ioredis Lua script API against installed version

Phases with standard patterns (skip research-phase):
- **Phase 1:** `globalThis` singleton is canonical Next.js guidance
- **Phase 2:** Redis Hash/List CRUD is well-documented
- **Phase 3:** Set-based reverse index is a standard Redis pattern
- **Phase 5:** TTL pipeline is straightforward ioredis usage

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | ioredis version unverified at cutoff — run `npm show ioredis version` |
| Features | HIGH | Direct analysis of Game type and all repository mutation patterns |
| Architecture | HIGH | All files read; layer changes traced end-to-end |
| Pitfalls | HIGH | All grounded in direct source code inspection |

**Overall confidence:** HIGH

### Gaps to Address

- **`submitMove` atomic strategy**: Lua vs WATCH/MULTI/EXEC — flag Phase 4 for `/gsd-research-phase`
- **`getActiveConnectionCount` replacement**: `playerTokens.size` used for monitoring; no Redis equivalent defined — decide if metric is needed before Phase 3
- **Integration test infrastructure**: `ioredis-mock` vs real Redis (Docker) — decide in Phase 1 test setup
- **`api/_lib/game.logic.ts` scope**: Legacy routes still call `api/_lib/` directly — confirm whether Phase 4 covers both old and new repository paths

## Sources

### Primary (HIGH confidence)
- Direct codebase analysis — `src/server/services/`, `src/server/repositories/`, `src/lib/types.ts`
- ioredis v5 documentation — built-in types, connection options, pipeline/multi API

### Secondary (MEDIUM confidence)
- Next.js documentation — `globalThis` database singleton pattern for HMR safety
- Redis data type semantics — Hash, List, Set behavior and TTL per-key guarantees

---
*Research completed: 2026-04-23*
*Ready for roadmap: yes*
