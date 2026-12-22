# Milestone v1.1 Requirements — Redis Service Migration

**Milestone:** v1.1 Redis Service Migration
**Scope:** Move game and token state from in-memory Maps to Redis using the v1.0 modules
**Status:** Complete (pending production REDIS_URL)

---

## Services

- [x] **SVC-01**: Services, repositories and routes are async; a read returns a copy and every mutation is written back through `updateGame`
- [x] **SVC-02**: `game.service.ts` stores games in the split keys (`game:{id}:meta|players|rounds`); `games.model.ts` is deleted
- [x] **SVC-03**: Two concurrent updates to one game (e.g. both players' `submitMove`) both apply — Lua compare-and-set on `meta.version` with retry
- [x] **SVC-04**: `playerToken.service.ts` stores tokens in `token:{t}` hashes plus the `game:{id}:tokens` set; `playerTokens.model.ts` is deleted
- [x] **SVC-05**: Every game and token key has a TTL — 3600s active (refreshed on write), 300s after `finished`, 600s after all local SSE connections drop

## Fixes found during planning

- [x] **FIX-01**: `executeRematch` creates tokens before `setGame`, so stored players keep their token ids
- [x] **FIX-02**: A token signature of the wrong length returns 401 instead of throwing (500)
- [x] **FIX-03**: The disconnect timer no longer deletes a game; it sets the abandoned TTL and the game's tokens expire with it

## Testing

- [x] **TEST-01**: Repository tests run the real services against `ioredis-mock` (mock only monitoring)
- [x] **TEST-02**: Playwright starts the docker compose Redis before the dev server

---

## Future Requirements (deferred)

- v1.2 SSE fan-out via Redis Pub/Sub — one subscriber per instance; `broadcastToGame`/`sendToPlayer` publish to `game:{id}:events`
- Extract the duplicated `buildAIMoveHistory` (lobby and game repositories) into `src/server/utils/`

## Out of Scope

- Moving `connections.model.ts` or `disconnectTimers.model.ts` to Redis — non-serializable runtime objects
- Persistent game history / analytics

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SVC-01 | Phase 3 | Complete |
| FIX-01 | Phase 3 | Complete |
| TEST-01 | Phase 3 | Complete |
| SVC-02 | Phase 4 | Complete |
| SVC-03 | Phase 4 | Complete |
| SVC-05 | Phase 4, 5 | Complete |
| FIX-03 | Phase 4 | Complete |
| TEST-02 | Phase 4 | Complete |
| SVC-04 | Phase 5 | Complete |
| FIX-02 | Phase 5 | Complete |
