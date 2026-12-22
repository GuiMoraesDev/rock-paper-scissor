# Milestone v1.0 Requirements — Redis Migration (Infrastructure)

**Milestone:** v1.0 Redis Migration
**Scope:** Redis infrastructure layer only — client, key schema, serializers, env config, Docker setup
**Status:** Active

---

## Infrastructure

- [x] **INFRA-01**: Developer can connect to Redis from Next.js API routes without connection leaks on hot-reload (ioredis `globalThis.__redis` singleton)
- [x] **INFRA-02**: All Redis key names are defined in a single canonical schema file — no hardcoded key strings scattered across services
- [x] **INFRA-03**: Typed serializers/deserializers exist for all Redis-stored domain types, with unit tests covering `null`, `false`, and numeric edge cases
- [x] **INFRA-04**: HMAC signing uses a stable `PLAYER_TOKEN_SECRET` env var — tokens survive server restarts
- [x] **INFRA-05**: A `refreshGameTTL` helper pipelines TTL on all game keys atomically — no partial expiry across split keys
- [x] **INFRA-06**: Developer can start a local Redis instance with a single `docker compose up` — no manual Redis installation required (Dockerfile + docker-compose.yml)

---

## Future Requirements (deferred)

- Game state persistence — replace `games.model.ts` in-memory Map with Redis split-key model
- Token persistence — replace `playerTokens.model.ts` in-memory Map with Redis Hash + reverse-index Set
- Repository async migration — all repositories go async with explicit `setGame` write-back
- Atomic `submitMove` — Lua script or `WATCH/MULTI/EXEC` to prevent concurrent move race condition
- TTL wiring — `expireGame` called on `finished` transition (300s TTL on all game keys)

---

## Out of Scope

- SSE fan-out across instances via Redis Pub/Sub — connections remain single-instance
- Moving `connections.model.ts` to Redis — SSE controllers are non-serializable runtime objects
- Moving `disconnectTimers.model.ts` to Redis — NodeJS timeouts are non-serializable
- Persistent game history / analytics — games expire after TTL and are gone
- Removing sessionStorage from the browser — token transmission mechanism unchanged

---

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| INFRA-04 | Phase 1 | Complete |
| INFRA-06 | Phase 1 | Complete |
| INFRA-01 | Phase 2 | Complete |
| INFRA-02 | Phase 2 | Complete |
| INFRA-03 | Phase 2 | Complete |
| INFRA-05 | Phase 2 | Complete |
