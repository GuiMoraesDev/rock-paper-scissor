# Rock Paper Scissors — Redis Migration

## What This Is

A real-time multiplayer Rock Paper Scissors game built on Next.js 15 App Router. Players create or join games, play through configurable rounds, and see live results via SSE. This milestone replaces the server's in-memory `Map` singletons with Redis as the shared state store, making game state durable across server restarts and consistent across multiple server instances.

## Core Value

Game state survives server restarts and is shared across all server instances — no player ever loses a game in progress due to infrastructure.

## Current Milestone: v1.0 Redis Migration

**Goal:** Replace in-memory Map singletons with Redis using proper data modeling — split data structures, not a god object.

**Target features:**
- Migrate `games.model.ts` to Redis with decomposed data structures (game metadata, players, round results in separate keys)
- Migrate `playerTokens.model.ts` to Redis with TTL-based expiry
- Token validation reads Redis as source of truth
- Keep `connections` and `disconnectTimers` in-memory (non-serializable)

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
| Replace in-memory Maps with Redis | Persistence + multi-instance scale | — Active |
| Use `ioredis` as Redis client | Mature, full-featured Node.js Redis client; safe for Next.js API routes | — Decided |
| Split Game data into multiple Redis keys (no god object) | Proper Redis modeling; granular reads/writes; avoids full-object serialization on every mutation | — Decided |
| Keep `connections` and `disconnectTimers` in-memory | SSE controllers and NodeJS.Timeout are non-serializable runtime objects | — Decided |
| TTL-based expiry instead of explicit delete on game-finished | Results screen needs to read game state for ~5 min post-finish; TTL handles cleanup automatically | — Decided |
| Token stored in Redis alongside HMAC | Redis becomes revocation source of truth; enables token invalidation without HMAC secret changes | — Active |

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
*Last updated: 2026-04-23 — Milestone v1.0 started*
