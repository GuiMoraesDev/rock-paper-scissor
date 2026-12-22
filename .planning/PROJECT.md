# Rock Paper Scissors — Redis Migration

## What This Is

A real-time multiplayer Rock Paper Scissors game built on Next.js 15 App Router. Players create or join games, play through configurable rounds, and see live results via SSE. This milestone replaces the server's in-memory `Map` singletons with Redis as the shared state store, making game state durable across server restarts and consistent across multiple server instances.

## Core Value

Game state survives server restarts and is shared across all server instances — no player ever loses a game in progress due to infrastructure.

## Current Milestone: v1.1 Redis Service Migration

**Goal:** Game and token state live in Redis, built on the v1.0 infrastructure (`src/server/redis/`). Concurrent writes are atomic and every key expires.

**Target features:**
- `game.service.ts` and `playerToken.service.ts` read and write Redis; `games.model.ts` and `playerTokens.model.ts` are deleted
- Services, repositories and routes are async, with explicit write-back through `updateGame`
- Atomic read-modify-write via a Lua compare-and-set on `meta.version` (covers concurrent `submitMove`)
- TTLs: 3600s active (refreshed on every write), 300s finished, 600s abandoned

Previous milestone: v1.0 Redis Infrastructure, complete 2026-12-22 (`milestones/v1.0-*.md`).

## Requirements

### Validated

- ✓ Real-time multiplayer game via SSE (server→client) + HTTP POST (client→server) — existing
- ✓ HMAC-signed player token authentication (`X-Player-Token` header / query param) — existing
- ✓ Game lifecycle state machine: `waiting → ready → playing → round-result → finished` — existing
- ✓ AI opponent with easy/normal/hard difficulty — existing
- ✓ Lobby management: mark ready, add AI, kick player, leave game — existing
- ✓ Rematch flow between human players — existing
- ✓ Player disconnect handling with 30-second grace timers — existing
- ✓ Full move history stored per game (`roundResults: RoundResult[]`) — existing
- ✓ `sanitizeGame` boundary: moves hidden until round resolves — existing

### Active

- [ ] Redis replaces `games.model.ts` in-memory `Map<gameId, Game>` as the authoritative game store
- [ ] Redis replaces `playerTokens.model.ts` in-memory `Map<token, PlayerMeta>` as the authoritative token store
- [ ] Game data is split across multiple Redis keys/structures — no single serialized `Game` JSON blob (god object)
- [ ] Token validation checks Redis as source of truth (in addition to HMAC signature verification)
- [ ] Finished games are auto-expired in Redis after a ~5-minute TTL (results screen window), not deleted immediately
- [ ] Game state persists across Next.js server restarts
- [ ] Multiple server instances share a single Redis state (no split-brain)

### Out of Scope

- Removing sessionStorage from the browser — token is still sent by the browser; Redis just validates what's sent
- Moving `connections.model.ts` (SSE controllers) to Redis — SSE streams are inherently per-process
- Moving `disconnectTimers.model.ts` (NodeJS timeouts) to Redis — timers are inherently per-process
- Changing the token transmission mechanism (still `X-Player-Token` header / `token` query param)
- Real-time fan-out across instances via Redis Pub/Sub — SSE connections remain single-instance for now
- Persistent game history / analytics — games expire after TTL and are gone

## Context

Current architecture uses four in-memory `Map` singletons as the data layer (`games`, `playerTokens`, `connections`, `disconnectTimers`). Services own exactly one model each, and repositories compose services into domain actions. The migration targets only the two persistent-state models (`games`, `playerTokens`); the two ephemeral models (`connections`, `disconnectTimers`) stay in-memory because they hold non-serializable runtime objects (SSE stream controllers, `NodeJS.Timeout`).

The `Game` type already contains `roundResults: RoundResult[]` — full move history across all rounds is stored on the `Game` object and will naturally persist in Redis without schema changes.

## Constraints

- **Tech**: Must use `ioredis`
- **Data modeling**: Game data must be decomposed into multiple Redis keys/structures — no god object (no single JSON-serialized `Game` blob)
- **SSE**: `connections.model.ts` cannot move to Redis; SSE fan-out across instances is out of scope for this milestone
- **Timers**: Disconnect grace timers (`disconnectTimers.model.ts`) stay in-process; multi-instance disconnect handling is deferred
- **Next.js**: Redis client must be safe for Next.js API route edge cases (hot reload, serverless cold starts)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Replace in-memory Maps with Redis | Persistence + multi-instance scale | ✓ Shipped v1.1 |
| Use `ioredis` as Redis client | Mature, full-featured Node.js Redis client; safe for Next.js API routes | — Decided |
| Split Game data into multiple Redis keys (no god object) | Proper Redis modeling; granular reads/writes; avoids full-object serialization on every mutation | — Decided |
| Keep `connections` and `disconnectTimers` in-memory | SSE controllers and NodeJS.Timeout are non-serializable runtime objects | — Decided |
| TTL-based expiry instead of explicit delete on game-finished | Results screen needs to read game state for ~5 min post-finish; TTL handles cleanup automatically | — Decided |
| Token stored in Redis alongside HMAC | Redis becomes revocation source of truth; enables token invalidation without HMAC secret changes | ✓ Shipped v1.1 |
| Lua compare-and-set on `meta.version` for every game update | WATCH/MULTI is unsafe on a shared singleton connection; one mechanism covers move, ready and next-round races | — Decided (v1.1) |
| Disconnect timer expires the game (600s) instead of deleting it | With shared state, an instance with zero local connections must not delete a game another instance is serving | — Decided (v1.1) |
| Delete the Redis-backed model files, no re-export shims | `redis/` is the persistence layer; `models/` keeps only in-memory runtime stores | — Decided (v1.1) |
| SSE fan-out stays per instance; Pub/Sub deferred to v1.2 | Broadcasts reach only the handling instance's streams; reconnect recovers state from Redis | — Known limitation |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-22 — Milestone v1.1 shipped (production Redis: Vercel Marketplace `rps-redis`, iad1)*
