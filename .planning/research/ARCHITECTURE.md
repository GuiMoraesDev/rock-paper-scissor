# Architecture Patterns: Redis Migration

**Domain:** Real-time multiplayer game state persistence
**Researched:** 2026-04-23
**Confidence:** HIGH (based on direct codebase analysis + established ioredis/Redis patterns)

---

## Recommended Architecture

The migration keeps the existing layer contract intact. Models become thin async Redis wrappers. Services stay the single owner of their model. Repositories already compose services — they gain no new Redis awareness. Routes remain unchanged.

```
routes → repositories → services → redis-models → Redis
                                 ↑
                         (only change is here)
```

The key insight: the current `games.model.ts` is a one-liner (`new Map`). Its Redis replacement is also a thin wrapper — a module that exports a Redis client instance and a set of typed key-builder functions. Services own all Redis I/O; models own only the client and key schema.

---

## New Components

### 1. Redis Client Singleton — `src/server/redis/client.ts`

**Responsibility:** Export one connected ioredis instance, safe for Next.js hot reload.

Next.js in development hot-reloads API route modules on every change, creating multiple ioredis connections unless the client is cached on the Node.js `global` object. This is the same pattern used for Prisma in Next.js.

```typescript
import Redis from "ioredis";

type GlobalWithRedis = typeof globalThis & { _redis?: Redis };

const getRedisClient = (): Redis => {
  const g = globalThis as GlobalWithRedis;
  if (!g._redis) {
    g._redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: false,
    });
  }
  return g._redis;
};

export const redis = getRedisClient();
```

**Why global cache:** ioredis connections are expensive. Next.js dev mode can create hundreds of leaked connections without this guard. Production (single process or serverless) is unaffected because the module cache is stable.

---

### 2. Key Schema — `src/server/redis/keys.ts`

**Responsibility:** Single source of truth for all Redis key strings. No key is constructed outside this file.

```typescript
export const keys = {
  // Game keys
  gameMeta:    (gameId: string) => `game:${gameId}:meta`,
  gamePlayers: (gameId: string) => `game:${gameId}:players`,
  gameRounds:  (gameId: string) => `game:${gameId}:rounds`,

  // Token keys
  token:       (token: string)  => `token:${token}`,
  gameTokens:  (gameId: string) => `game:${gameId}:tokens`,
} as const;
```

**Key design rationale:**

| Key | Redis type | Content | TTL |
|-----|-----------|---------|-----|
| `game:{id}:meta` | Hash | `id`, `rounds`, `currentRound`, `status`, `winner?`, `rematchRequestedBy?`, `aiDifficulty?` | 5 min after `finished` |
| `game:{id}:players` | List (JSON strings) | Array of `ServerPlayer` objects, index = playerIndex | Same as meta |
| `game:{id}:rounds` | List (JSON strings) | Array of `RoundResult` objects, append-only | Same as meta |
| `token:{token}` | Hash | `gameId`, `playerIndex`, `role` | Match game TTL |
| `game:{id}:tokens` | Set | All token strings belonging to this game | Same as meta |

The `game:{id}:tokens` set is the index that replaces the current O(n) `playerTokens.forEach` scan in `findTokenByGameAndPlayer` and `deleteTokensByGame`.

---

### 3. Serialization Helpers — `src/server/redis/serialize.ts`

**Responsibility:** Type-safe JSON encode/decode for Redis string values. Redis stores everything as strings; this module is the single conversion boundary.

```typescript
export const encode = <T>(value: T): string => JSON.stringify(value);

export const decode = <T>(raw: string | null): T | null => {
  if (!raw) return null;
  try { return JSON.parse(raw) as T; }
  catch { return null; }
};
```

Used by services when reading/writing List items (players, rounds). Hash fields for primitives (strings, numbers) go directly without JSON encoding.

---

## Modified Components

### `src/server/models/games.model.ts` — becomes key reference

Before: exports `games: Map<string, Game>`
After: re-exports `redis` client and game key functions as the "model" surface. The actual Redis client comes from `client.ts`; this file becomes a domain-scoped alias.

```typescript
// After migration — thin re-export
export { redis } from "../redis/client";
export { keys } from "../redis/keys";
```

Alternatively, delete the file and have `game.service.ts` import from `redis/client` and `redis/keys` directly. Either works; the first preserves the import path for anyone already importing from `models/games.model`.

### `src/server/models/playerTokens.model.ts` — same pattern

Before: exports `playerTokens: Map<string, PlayerMeta>`
After: thin re-export of redis client and token keys, or deleted in favor of direct imports in `playerToken.service.ts`.

### `src/server/services/game.service.ts` — all functions become async

Every function that reads or writes game state must become `async` because ioredis operations return Promises.

**Function-by-function changes:**

| Function | Current | After |
|----------|---------|-------|
| `setGame` | `games.set(game.id, game)` | Pipeline: `HSET game:meta`, `DEL game:players`, `RPUSH game:players` (each player JSON), `DEL game:rounds`, `RPUSH game:rounds` (each result JSON) |
| `getGameById` | `games.get(id)` | Pipeline: `HGETALL game:meta`, `LRANGE game:players 0 -1`, `LRANGE game:rounds 0 -1` → reassemble `Game` object |
| `hasGame` | `games.has(id)` | `EXISTS game:meta` |
| `deleteGame` | `games.delete(id)` | Pipeline: `DEL game:meta`, `DEL game:players`, `DEL game:rounds` |
| `getGameCount` | `games.size` | `KEYS game:*:meta` count (avoid in production — use a counter key instead) |
| `generateGameId` | sync callback | `isUnique` callback must become async: `async (id) => !(await hasGame(id))` |

**Critical: `setGame` design.** The current repositories mutate the `Game` object in-place (`game.players[0].score++`, `game.roundResults.push(result)`, etc.) then rely on the Map reference being live. With Redis, this no longer works — a mutated local `Game` object must be written back explicitly. The migration must change repositories to call `setGame` after every mutation. **This is the biggest behavioral change in the entire migration.**

### `src/server/services/playerToken.service.ts` — all token functions become async

| Function | Current | After |
|----------|---------|-------|
| `setPlayerToken` | `playerTokens.set(token, meta)` | `HSET token:{token} gameId meta.gameId playerIndex meta.playerIndex role meta.role` + `SADD game:{gameId}:tokens {token}` |
| `getPlayerMeta` | `playerTokens.get(token)` | `HGETALL token:{token}` → typed `PlayerMeta` |
| `deletePlayerToken` | `playerTokens.delete(token)` | `DEL token:{token}` + `SREM game:{gameId}:tokens {token}` |
| `findTokenByGameAndPlayer` | O(n) Map scan | `SMEMBERS game:{gameId}:tokens` → filter by playerIndex via `HGET token:{t} playerIndex` (pipeline all lookups) |
| `deleteTokensByGame` | O(n) forEach + delete | `SMEMBERS game:{gameId}:tokens` → pipeline `DEL token:{t}` for each + `DEL game:{gameId}:tokens` |
| `getActiveConnectionCount` | `playerTokens.size` | Maintain a `connections:count` counter key, or use `DBSIZE` (imprecise) |

**TTL strategy for tokens:** When `setPlayerToken` is called, also call `EXPIREAT token:{token}` to match the game's TTL. When the game TTL is set (on `finished`), call a helper that re-sets TTL on all tokens in `game:{gameId}:tokens`.

---

## Data Flow: Split-Key Reads

When a repository calls `getGameById`, the service must reconstruct a full `Game` object from three Redis keys. Use a pipeline to issue all reads in a single round-trip:

```typescript
export const getGameById = async ({ id }: Pick<Game, "id">): Promise<Game | undefined> => {
  const normalizedId = id.toUpperCase();
  const pipeline = redis.pipeline();
  pipeline.hgetall(keys.gameMeta(normalizedId));
  pipeline.lrange(keys.gamePlayers(normalizedId), 0, -1);
  pipeline.lrange(keys.gameRounds(normalizedId), 0, -1);
  const [[, meta], [, playerStrings], [, roundStrings]] = await pipeline.exec() ?? [];

  if (!meta || Object.keys(meta).length === 0) return undefined;

  return {
    id: normalizedId,
    rounds: Number(meta.rounds),
    currentRound: Number(meta.currentRound),
    status: meta.status as Game["status"],
    winner: meta.winner as Game["winner"],
    rematchRequestedBy: meta.rematchRequestedBy !== undefined
      ? Number(meta.rematchRequestedBy)
      : undefined,
    aiDifficulty: meta.aiDifficulty as Game["aiDifficulty"],
    aiMoveHistory: meta.aiMoveHistory ? JSON.parse(meta.aiMoveHistory) : undefined,
    players: (playerStrings as string[]).map(s => JSON.parse(s)),
    roundResults: (roundStrings as string[]).map(s => JSON.parse(s)),
  };
};
```

**One pipeline = one network round-trip** for what is conceptually a single "read game" operation. This is the correct approach; issuing three separate `await` calls would add two extra round-trips.

---

## Atomic Multi-Key Operations

Several operations must touch multiple keys atomically to avoid partial-write states visible to concurrent requests.

### Pattern: Pipeline for atomic writes

ioredis pipelines batch commands but are not transactional — a server crash mid-pipeline leaves partial state. For this game's requirements (no financial data, TTL-based cleanup) this is acceptable. Use pipelines for all multi-key writes.

### Pattern: MULTI/EXEC for true atomicity (use sparingly)

Only needed where partial state would cause a correctness bug. Examples:

- **`setGame` on a new game**: create meta + players + tokens in one transaction. If server crashes after writing meta but before players, `getGameById` would return a broken object.
- **`executeRematch`**: create new game + tokens, then delete old game + tokens. If interrupted, two games could exist for the same players.

```typescript
// Atomic new-game write
const tx = redis.multi();
tx.hset(keys.gameMeta(gameId), metaFields);
tx.rpush(keys.gamePlayers(gameId), ...playerJsonStrings);
tx.sadd(keys.gameTokens(gameId), token);
tx.hset(keys.token(token), tokenFields);
await tx.exec();
```

**Rule of thumb:** Use `multi()` for create and delete operations where partial writes would break game integrity. Use `pipeline()` for reads and field updates where the worst case is a stale broadcast.

---

## Mutation Pattern Change in Repositories

**This is the critical behavioral change.** Current repositories mutate the game in-place:

```typescript
// Current (works with Map — mutation is live immediately)
const game = getGameById({ id: gameId });
game.players[playerIndex].ready = true;
// no setGame call needed — Map holds reference
```

After migration, the local `Game` object is a deserialized snapshot. Mutation is local only. Every repository function that mutates game state must end with an explicit `await setGame({ game })`.

**Options for handling this:**

**Option A — Full object write-back (simplest, recommended for this codebase)**
Repositories keep their current shape. After every mutation, they call `setGame`. This minimizes changes to repository logic.

Downside: `setGame` rewrites all three Redis structures (meta hash, players list, rounds list) even when only one field changed. For a game with many rounds, this means re-writing a growing list every time. Acceptable at this scale.

**Option B — Field-level writes in services**
Add targeted service functions: `setPlayerMove`, `setGameStatus`, `appendRoundResult`, etc. Each issues the minimal Redis command (`HSET game:meta status playing` vs full `setGame`).

Benefit: fewer bytes written per operation. Cost: more service functions, repositories must call the right targeted function instead of generic `setGame`.

**Recommendation:** Start with Option A (full write-back). It preserves repository logic almost unchanged and is easier to test. Optimize to Option B in a future pass if Redis write throughput becomes a concern.

---

## Component Boundaries — What Changes vs. What Stays

### Unchanged (no modifications needed)
- `src/server/models/connections.model.ts`
- `src/server/models/disconnectTimers.model.ts`
- `src/server/services/sse-connections.service.ts`
- `src/server/services/timers.service.ts`
- All `src/server/utils/` files
- All `src/app/api/` route handlers
- All `src/schemas/` files
- All client-side code

### New files (net-new, no existing file touched)
- `src/server/redis/client.ts` — ioredis singleton
- `src/server/redis/keys.ts` — key schema
- `src/server/redis/serialize.ts` — JSON encode/decode helpers

### Modified — model files (trivial)
- `src/server/models/games.model.ts` — replace Map export with redis re-export (or delete)
- `src/server/models/playerTokens.model.ts` — replace Map export with redis re-export (or delete)

### Modified — service files (all functions become async, I/O replaces Map calls)
- `src/server/services/game.service.ts` — all 6 functions become async
- `src/server/services/playerToken.service.ts` — all 9 functions become async

### Modified — repositories (add `await`, add `setGame` after mutations)
All 5 repository files require changes:
- `create.repository.ts` — add `await` to service calls
- `join.repository.ts` — add `await`, add `setGame` after player push
- `lobby.repository.ts` — add `await`, add `setGame` after every mutation
- `game.repository.ts` — add `await`, add `setGame` after every mutation
- `rematch.repository.ts` — add `await`, use `multi()` for `executeRematch`

---

## Build Order for Phases

Dependencies flow strictly: redis infrastructure → models → services → repositories. Each layer must be complete and tested before the next.

### Phase 1 — Redis infrastructure (no behavior change)
Build `client.ts`, `keys.ts`, `serialize.ts`. Write tests against a real Redis instance (or `ioredis-mock`). No existing files change. This phase is purely additive.

**Deliverable:** Importable Redis client + typed key builders + encode/decode helpers, all tested.

### Phase 2 — `game.service.ts` migration
Replace Map operations with Redis pipelines in `game.service.ts`. Keep all function signatures identical but change return types to `Promise<T>`. Update `games.model.ts` accordingly.

**Deliverable:** `getGameById`, `setGame`, `hasGame`, `deleteGame` all read/write Redis. Unit tests mock ioredis. `generateGameId` becomes async.

### Phase 3 — `playerToken.service.ts` migration
Replace Map operations with Redis in `playerToken.service.ts`. The `game:{id}:tokens` Set enables O(1) token lookups per game. Update `playerTokens.model.ts` accordingly.

Critical: `verifyToken` inside `playerToken.service.ts` calls `getPlayerMeta` synchronously today. After migration, `getPlayerMeta` is async, which means `verifyToken` becomes async, which means `authenticatePlayer` and `authenticateSSE` become async.

**Deliverable:** All token functions async, token index (`game:{id}:tokens` Set) maintained.

### Phase 4 — Repository migration
Update all 5 repositories: add `await` to every service call, add `setGame` after every mutation, replace `executeRematch` with a `multi()` transaction.

This phase is the widest change by file count but the most mechanical: it is primarily adding `await` and `setGame` calls. No new logic.

**Deliverable:** All repositories work end-to-end with Redis. Existing integration tests (if any) pass.

### Phase 5 — TTL wiring
After game status transitions to `finished`, call `redis.expire` on all four game keys and all associated token keys. Wire this into `submitMove` (in `game.repository.ts`) at the point where `isFinished` is detected. 300 seconds (5 min) matches the PROJECT.md requirement.

**Deliverable:** Finished games auto-expire. No manual cleanup needed.

---

## TTL Expiry Implementation

Set TTL on all five keys belonging to a game atomically when status transitions to `finished`:

```typescript
// Called once, inside submitMove when isFinished === true
const setGameTTL = async ({ gameId, ttlSeconds }: SetGameTTLParams): Promise<void> => {
  const tokens = await redis.smembers(keys.gameTokens(gameId));
  const pipeline = redis.pipeline();
  pipeline.expire(keys.gameMeta(gameId), ttlSeconds);
  pipeline.expire(keys.gamePlayers(gameId), ttlSeconds);
  pipeline.expire(keys.gameRounds(gameId), ttlSeconds);
  pipeline.expire(keys.gameTokens(gameId), ttlSeconds);
  for (const token of tokens) {
    pipeline.expire(keys.token(token), ttlSeconds);
  }
  await pipeline.exec();
};
```

This belongs in `game.service.ts` as `expireGame`. Repositories call it; they do not construct key names directly.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: God Object Serialization
**What:** Storing the entire `Game` as `JSON.stringify(game)` in a single String key.
**Why bad:** Every field update rewrites the entire blob. Concurrent writes race. Defeats Redis's native data structures.
**Instead:** Use the split-key design: Hash for scalar fields, Lists for arrays.

### Anti-Pattern 2: Skipping the pipeline on multi-key reads
**What:** `const meta = await redis.hgetall(...)`, then `const players = await redis.lrange(...)`, then `const rounds = await redis.lrange(...)` as three sequential awaits.
**Why bad:** Three network round-trips where one pipeline achieves the same result. Under load (multiple concurrent requests), this triples Redis latency per game read.
**Instead:** Always pipeline multi-key reads for a single logical entity.

### Anti-Pattern 3: Services calling `redis` directly in repositories
**What:** A repository importing `redis` from `client.ts` and issuing `redis.hset(...)` directly.
**Why bad:** Breaks layer contract. Key construction and Redis I/O logic leaks into repositories. Redis key schema becomes untestable.
**Instead:** Repositories only call service functions. Services own all Redis I/O.

### Anti-Pattern 4: Forgetting `setGame` after in-place mutation
**What:** Repository mutates local `Game` object, returns sanitized result, but never calls `setGame`. State is correct for the current request but lost on the next read.
**Why bad:** Silent correctness bug. The game progresses in memory but Redis holds stale state.
**Instead:** Every repository function that mutates `game.*` ends with `await setGame({ game })`.

### Anti-Pattern 5: Synchronous `generateGameId` with async `hasGame`
**What:** `generateGameId` accepts a synchronous `isUnique` callback, but after migration `hasGame` returns `Promise<boolean>`.
**Why bad:** Checking `!hasGame(id)` inside a sync callback will use the unresolved Promise as a truthy value — always returning `true`, allowing duplicate IDs.
**Instead:** Change `generateGameId` to accept an `async isUnique` callback and `await` it internally.

---

## Scalability Considerations

| Concern | Current (in-memory) | After Redis migration |
|---------|--------------------|-----------------------|
| Server restart | All state lost | State survives |
| Multiple instances | Split-brain (each instance has own Map) | Shared state via Redis |
| Concurrent move submissions | No race (single-process JS is single-threaded) | Race possible: two requests can both read stale game, both write back conflicting state. Low risk for this game (moves are idempotent per player), but worth noting. |
| Game count at scale | O(1) Map.size | Avoid `KEYS game:*:meta` in production — maintain a `game:count` counter key if needed |

---

## Sources

- Direct codebase analysis: `src/server/` layer (HIGH confidence)
- ioredis patterns: training knowledge (MEDIUM confidence — ioredis API is stable, global singleton pattern is well-established)
- Redis data modeling (Hash + List split): training knowledge cross-referenced with ioredis documentation patterns (MEDIUM confidence)
