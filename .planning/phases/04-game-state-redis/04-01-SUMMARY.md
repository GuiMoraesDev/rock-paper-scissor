# Phase 4 Summary — Game state in Redis

**Completed:** 2026-12-22 · **Requirements:** SVC-02, SVC-03, FIX-03, TEST-02 (SVC-05 games half)

## Delivered
- `saveGame` Lua compare-and-set on `meta.version`; rewrites meta/players/rounds, skips empty lists, sets TTL on all four game keys atomically.
- `game.service.ts` on Redis: pipelined reads, `setGame` refuses an existing id, `updateGame` retries up to 5 times, TTL 3600 active / 300 finished, `markGameAbandoned` (600) replaces the disconnect-timer `deleteGame`.
- `games.model.ts` deleted. `ioredis-mock` + `client.mock.ts` for unit tests; Playwright starts the docker compose Redis.
- Tests: save-game, Redis round-trip, duplicate create, TTLs, abandoned TTL, concurrent `submitMove`.

## Deviations
- `expireGame({ ttlSeconds })` became `markGameAbandoned({ gameId })` so routes never import `redis/` (layer rule).
- `refreshGameTTL` on `finished` is deferred to Phase 5: `saveGame` already sets 300s on game keys, and token hashes do not exist until Phase 5.

## Verification
122/122 unit, types, lint, build, e2e 5/5 twice (retries off) against docker Redis; every `game:*` key had a TTL (≤300 finished, ≤600 abandoned).
