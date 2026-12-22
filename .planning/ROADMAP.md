# Roadmap: Rock Paper Scissors — Redis Service Migration (v1.1)

## Overview

Phase 3 does the whole sync-to-async ripple while still on Maps, with reads returning copies, so `main` never runs Redis without atomic writes. Phase 4 moves games to Redis with a Lua compare-and-set and TTLs. Phase 5 moves tokens. Each phase is one PR under 400 changed lines of code.

## Phases

- [x] **Phase 3: Async services and explicit write-back (still on Maps)** - SVC-01, FIX-01, TEST-01
- [x] **Phase 4: Game state in Redis** - SVC-02, SVC-03, SVC-05, FIX-03, TEST-02
- [x] **Phase 5: Tokens in Redis** - SVC-04, SVC-05, FIX-02

## Phase Details

### Phase 3: Async services and explicit write-back
**Depends on**: v1.0
**Budget**: ~260 lines code, ~250 lines tests
**Changes**:
- `game.service.ts`: `setGame` stores a `structuredClone`; `getGameById` returns a clone; `hasGame({ gameId })`, `deleteGame({ gameId })` take objects; new `updateGame({ gameId, mutate })` returns `mutate`'s result or `undefined`; `generateGameId({ isUnique })` awaits `isUnique`. All async.
- `authenticatePlayer` / `authenticateSSE` return `Promise<AuthResult>`.
- All 5 repositories async; validation and mutation move inside `updateGame` (throw `ApiError` inside `mutate`); side effects (`trackAction`, broadcasts, token writes) stay outside `mutate`.
- `executeRematch` creates tokens before `setGame` (FIX-01).
- All 13 routes `await` auth and repository calls; events route `start` and abort handler async.
- `vitest.config.ts`: `test.env.PLAYER_TOKEN_SECRET`.
**Tests first** (red on current code):
- `game.service.test.ts`: mutating a read does not change the store; `updateGame` persists and returns result; unknown id → `undefined`; `generateGameId` skips an id when `isUnique` resolves `false`.
- `lobby.repository.test.ts`, `game.repository.test.ts`, `join.repository.test.ts`, `rematch.repository.test.ts`: each mutation persists; second move resolves the round; last round finishes with a winner; rematch players have the new token ids; deny clears `rematchRequestedBy`.
**Delete**: `getGameCount`; every reliance on mutating a live Map reference; the sync `getGameById` mock in `playerToken.service.test.ts`.
**Success criteria**: unit, types, lint, e2e green; behaviour unchanged.

### Phase 4: Game state in Redis
**Depends on**: Phase 3
**Budget**: ~170 lines code, ~200 lines tests
**Changes**:
- First task: confirm `ioredis-mock` works with ioredis 6.2 for `eval` and `ttl`; else a `test:integration` vitest project against docker Redis.
- New `src/server/redis/game-ttl.ts`: `ACTIVE_GAME_TTL_SECONDS = 3600`, `FINISHED_GAME_TTL_SECONDS = 300`, `ABANDONED_GAME_TTL_SECONDS = 600`.
- New `src/server/redis/save-game.ts`: `saveGame({ game, expectedVersion, ttlSeconds }): Promise<boolean>` — Lua: check `meta.version`, `DEL` meta/players/rounds, rewrite (skip empty `RPUSH`), bump version, `EXPIRE` all keys.
- `game.service.ts`: Redis reads via pipeline + `deserializeGame`; `setGame` uses version 0 and throws on collision; `updateGame` retries up to 5 times and calls `refreshGameTTL(300)` on `finished`; `hasGame` uses `EXISTS`; new `expireGame({ gameId, ttlSeconds })`; private `normalizeGameId`.
- Events route: disconnect timer calls `expireGame` with the abandoned TTL (FIX-03).
- `playwright.config.ts`: `webServer` array starting `docker compose up redis` first.
**Tests first**: write-then-read equality; `Promise.all` of two `updateGame` calls applies both; created game TTL in (0, 3600]; finished TTL ≤ 300; `deleteGame` leaves no keys; `saveGame` refuses a stale version; two concurrent `submitMove` resolve the round with both moves.
**Delete**: `src/server/models/games.model.ts`; Map/`structuredClone` implementation; `deleteGame` in the disconnect timer; "Map<gameId, Game>" wording in both CLAUDE.md files.
**Success criteria**: unit and e2e green against docker Redis; build passes; `redis-cli TTL` positive on every game key.
**Ops prerequisite**: production and preview Redis with `REDIS_URL` in Vercel before merge.

### Phase 5: Tokens in Redis
**Depends on**: Phase 4
**Budget**: ~110 lines code, ~140 lines tests
**Changes**:
- `getPlayerMeta({ token })` (HGETALL + `deserializePlayerMeta`); `setPlayerToken` one MULTI: HSET, EXPIRE active, SADD, EXPIRE set; `deletePlayerToken({ token, gameId })`; `findTokenByGameAndPlayer` via SMEMBERS + pipelined HGET; `deleteTokensByGame({ gameId })`.
- `verifyToken` async; signature length checked first (FIX-02).
- Update callers in create, join, lobby, rematch and the events route abort handler.
**Tests first**: token authenticates after `vi.resetModules` without re-registering; set-based find/delete leave no `token:*` keys; token TTL ≤ 3600; wrong-length signature → 401; kicked token no longer authenticates; rematch invalidates old tokens; finished game tokens TTL ≤ 300.
**Delete**: `src/server/models/playerTokens.model.ts`; `getActiveConnectionCount`; both `forEach` scans; comments in `verifyToken`; the re-register workaround in the reload test.
**Success criteria**: all green including e2e; `redis-cli KEYS '*'` empty ~5 min after a finished game.

## Known limitation

SSE broadcasts stay per instance. A player whose stream is on another instance misses live events until reconnect, which sends `game-state` from Redis. Fixed by v1.2 Pub/Sub.

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 3. Async services | 1/1 | Complete | 2026-12-22 |
| 4. Game state in Redis | 1/1 | Complete | 2026-12-22 |
| 5. Tokens in Redis | 1/1 | Complete | 2026-12-22 |
