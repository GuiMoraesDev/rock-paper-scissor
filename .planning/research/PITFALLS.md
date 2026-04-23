# Domain Pitfalls: Redis Migration

**Domain:** Adding Redis persistence to a real-time multiplayer game (Next.js 15 App Router + ioredis)
**Researched:** 2026-04-23
**Confidence:** HIGH — based on direct codebase analysis and ioredis/Next.js 15 behavior

---

## Critical Pitfalls

Mistakes that cause rewrites, data corruption, or silent auth failures.

---

### Pitfall 1: ioredis Client Proliferation on Next.js Hot Reload

**What goes wrong:** In development, Next.js Turbopack/webpack HMR re-evaluates server modules on every file save. A naively exported `new Redis(...)` at module top level creates a new TCP connection on every hot reload. Over a session, you accumulate dozens of open connections that are never closed, exhausting the Redis server's connection limit and causing `ECONNREFUSED` or `max clients reached` errors mid-session.

**Why it happens:** Node.js module cache is invalidated by HMR. The in-memory `games` and `playerTokens` Maps currently defined as module-level singletons have the same problem in theory — but Maps are zero-cost to recreate, while TCP sockets are not. A new `Redis` instance means a new socket.

**Consequences:**
- Redis server hits `maxclients` and starts rejecting connections.
- Silent failures: existing connections may work, new API routes get `ECONNREFUSED`.
- Hard to reproduce in production (no HMR), so it goes undetected until load testing.

**Prevention:** Use the `globalThis` escape hatch to persist the client across HMR cycles:

```ts
// src/server/models/redis.client.ts
import { Redis } from "ioredis";

declare global {
  // eslint-disable-next-line no-var
  var __redis: Redis | undefined;
}

const createRedisClient = (): Redis => {
  const client = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    lazyConnect: false,
    maxRetriesPerRequest: 3,
  });
  client.on("error", (err) => console.error("[redis] connection error", err));
  return client;
};

export const redis: Redis =
  globalThis.__redis ?? (globalThis.__redis = createRedisClient());
```

The `globalThis.__redis` reference survives HMR re-evaluation. This pattern is the standard approach used by Prisma, Drizzle, and other Node.js clients in Next.js projects.

**Detection:** In development, run `redis-cli CLIENT LIST` before and after several file saves. If the count grows unboundedly, the singleton guard is missing.

**Phase assignment:** Implement the `globalThis` singleton in the very first phase of the Redis migration, before any service migrates to using Redis. It is the foundation everything else depends on.

---

### Pitfall 2: Split-Key Partial Expiry — TTL Drift Between Related Keys

**What goes wrong:** Game data is split across multiple Redis keys (e.g., `game:{id}:meta`, `game:{id}:players`, `game:{id}:rounds`, `game:{id}:status`). When a game finishes and the 5-minute TTL is applied, each key's `EXPIRE` is issued in a separate Redis command. If the process crashes, is interrupted, or a network error occurs mid-loop, some keys get the TTL and others do not. The result is a permanently orphaned subset of keys — `game:{id}:players` may persist forever while `game:{id}:meta` expires, making the game partially readable but not fully reconstructable.

**Why it happens:** Split-key writes are only atomic if issued inside a single `MULTI/EXEC` pipeline. Individual `SET`/`EXPIRE` calls are not atomic. Even `Promise.all([expire(...), expire(...)])` sends commands in parallel but does not guarantee atomicity — a crash between the two means partial application.

**Consequences:**
- Orphaned keys accumulate. Redis memory grows indefinitely.
- `getGameById` reconstructs a partial `Game` object missing some fields, causing `undefined` access errors downstream — particularly when `sanitizeGame` reads `game.players[meta.playerIndex]`.
- Token-to-game validation succeeds (`game:{id}:meta` present) but game read fails — players see unexpected 500s after the lobby phase.

**Prevention:** Always apply TTL in a `MULTI/EXEC` pipeline or a Lua script:

```ts
// Set TTL atomically on all related keys when game finishes
const pipeline = redis.multi();
for (const key of getGameKeys(gameId)) {
  pipeline.expire(key, FINISHED_GAME_TTL_SECONDS);
}
await pipeline.exec(); // atomic: all-or-nothing
```

Define `getGameKeys(gameId)` as a single canonical function that returns all keys for a game. This function is also used for deletion in `deleteGame` and ensures no key is ever missed.

**Detection:** After simulating a finished game, run `redis-cli KEYS "game:*"` and check that all keys for the same game have the same TTL via `TTL key`. A mismatch of `-1` (no TTL) vs. a positive integer is the symptom.

**Phase assignment:** The TTL application pipeline must be built in the same phase that introduces the `finished` status transition. It cannot be deferred — orphaned keys are invisible until Redis memory fills up.

---

### Pitfall 3: Race Condition — Two Concurrent Move Submissions on Split Keys

**What goes wrong:** The current `submitMove` implementation reads the game, mutates it in-place, and then the updated game is implicitly persisted because it's the same Map reference. With split Redis keys, `submitMove` must do: `HGET game:{id}:players` → update in application memory → `HSET game:{id}:players`. Between the `HGET` and `HSET`, a second player's move submission can also `HGET`, see no moves set yet, and both writes overwrite each other's move. The result: only one move lands, the round never resolves, and the game locks up in `playing` state forever.

**Why it happens:** The in-memory Map is effectively an actor — all mutations are synchronous and single-threaded in Node. Redis is a remote store with network round-trips. Two HTTP requests handled concurrently (Node.js event loop, async/await) both reach the `HGET` before either completes the `HSET`.

**Consequences:**
- Game locks in `playing` state. Neither player sees a `round-result`.
- No error is thrown — both requests return 200 with partial state.
- Symptom is intermittent: only triggered when two players submit moves within the same event loop tick gap, which in practice is common at low latency.

**Prevention:** Use Redis optimistic locking (`WATCH` + `MULTI/EXEC`) for the move-submission read-modify-write cycle:

```ts
// Pseudocode for atomic move submission
const executeWithWatch = async (gameId, playerIndex, move) => {
  await redis.watch(`game:${gameId}:players`);
  const players = await redis.hgetall(`game:${gameId}:players`);
  // ... apply move to players ...
  const result = await redis
    .multi()
    .hset(`game:${gameId}:players`, updatedPlayers)
    .exec(); // returns null if WATCH was triggered (concurrent modification)
  if (result === null) throw new RetryableError("Concurrent move, retry");
};
```

Alternatively, since this is a two-player game and each player can only submit once per round, a simpler approach is to use a Redis Lua script for the conditional set (set move only if field is null), which is atomic by nature:

```lua
-- Set player move only if not already set
if redis.call("HGET", KEYS[1], ARGV[1]) == false then
  redis.call("HSET", KEYS[1], ARGV[1], ARGV[2])
  return 1
end
return 0
```

**Detection:** Write a concurrent test that fires two move submissions for the same game at the same time. With the bug, the round never resolves. Without it, both moves land atomically.

**Phase assignment:** Must be addressed in the phase that migrates `game.repository.ts → submitMove`. This is the highest-risk write path in the entire migration.

---

### Pitfall 4: Type Mismatch on Redis Deserialization — `null` vs. `"null"` vs. Missing Field

**What goes wrong:** Redis stores everything as strings. The `Game` type has fields that are `null` (e.g., `player.move: Move | null`), `undefined` (e.g., `game.winner?: string`), and booleans (e.g., `player.ready: boolean`). When you serialize to Redis via `HSET` and deserialize via `HGETALL`, `null` becomes the string `"null"`, `undefined` fields are omitted entirely (HGETALL returns them as `undefined`), `false` becomes `"false"`, and numbers become `"1"`.

Downstream, `sanitizeGame` reads `player.move` to decide whether the player has chosen — if `player.move === "null"` (a string) instead of `null`, `!!player.move` is `true`, and the game broadcasts `hasChosen: true` before the player has actually moved. `resolveRound` then receives `"null"` as a move string and returns an incorrect winner.

**Why it happens:** The existing code treats in-memory objects as source of truth. There is no serialization/deserialization boundary today — the `Game` object is mutated directly. Adding Redis adds that boundary, and it must be made explicit.

**Consequences:**
- `sanitizeGame` reports both players as having chosen when neither has.
- `resolveRound` receives an invalid move (`"null"`) — currently `resolveRound` would need to handle this gracefully or it throws.
- Player `ready` state is unreliable: `"false"` is truthy, so `game.players.every(p => p.ready)` passes even when no player is ready.

**Prevention:** Define explicit serialization/deserialization functions at the model boundary. Never scatter JSON.parse/stringify across service files:

```ts
// Canonical deserializer — call once on every Redis read
const deserializePlayer = (raw: Record<string, string>): ServerPlayer => ({
  id: raw.id,
  name: raw.name,
  ready: raw.ready === "true",
  move: raw.move === "null" || raw.move === undefined ? null : raw.move as Move,
  score: parseInt(raw.score, 10),
});
```

For complex nested fields (`roundResults: RoundResult[]`), store as a single JSON string in one Redis key rather than trying to denormalize each field:
- `game:{id}:roundResults` → `JSON.stringify(RoundResult[])`

**Detection:** Unit-test the deserializer with `{ ready: "false", move: "null", score: "0" }` and assert the output types match the `Game` TypeScript type exactly.

**Phase assignment:** Serializers/deserializers must be built and tested before any service migrates. They are the correctness contract for the entire migration.

---

### Pitfall 5: HMAC Secret Regenerated on Every Server Start — Token Invalidation Storm

**What goes wrong:** `playerToken.service.ts` generates `SERVER_SECRET` via `crypto.randomBytes(32)` at module initialization. Currently this is fine because tokens are only valid within the same server process. After the Redis migration, tokens are stored in Redis and survive across server restarts — but the HMAC signing key is regenerated on restart. Every existing token becomes cryptographically invalid instantly. All connected players get 401s when they next POST or reconnect SSE. The token is stored in Redis but the signature can no longer be verified.

**Why it happens:** The `randomBytes` call is at the top of the module file and runs once per process start. It was never designed to be stable across restarts.

**Consequences:**
- After any server restart (deploy, crash, scale event), all active players are silently logged out.
- `authenticatePlayer` / `authenticateSSE` return 401, client receives `Invalid or expired token`.
- The game state is alive in Redis but unreachable.

**Prevention:** Move `SERVER_SECRET` to a stable environment variable:

```ts
const SERVER_SECRET = Buffer.from(
  process.env.PLAYER_TOKEN_SECRET ?? (() => { throw new Error("PLAYER_TOKEN_SECRET is required"); })()
);
```

This is a prerequisite for the Redis migration. The secret must be set in all environments (local `.env.local`, staging, production) before any tokens are stored in Redis.

**Detection:** Start the dev server, create a game, restart the server, then attempt a POST action. Without the fix, you get 401. With the fix, the action succeeds.

**Phase assignment:** Fix `SERVER_SECRET` in the same phase as or immediately before migrating `playerTokens.model.ts` to Redis. This is a hard prerequisite — storing tokens in Redis is worthless if the verifier changes on restart.

---

## Moderate Pitfalls

---

### Pitfall 6: Missing Pipeline for Multi-Key Writes — Latency Budget Exceeded

**What goes wrong:** Each Redis call involves a network round-trip (~1ms locally, ~5-15ms in a real deployment). The current `createGame` repository calls `setGame` and `setPlayerToken` — two model writes. With split keys, `setGame` may write 4–6 keys (meta, players, rounds, status, aiDifficulty, aiMoveHistory). Issuing each as a separate `await redis.set(...)` means 4–6 sequential round-trips. A single `createGame` request that took <1ms now takes 10–50ms just in Redis round-trips.

**Prevention:** Use ioredis pipelining for all multi-key writes in a single repository function. ioredis supports `.pipeline()` which batches commands into a single socket write:

```ts
const pipeline = redis.pipeline();
pipeline.set(`game:${game.id}:meta`, JSON.stringify(meta));
pipeline.set(`game:${game.id}:players`, JSON.stringify(game.players));
pipeline.set(`game:${game.id}:rounds`, game.rounds.toString());
await pipeline.exec();
```

**Phase assignment:** Apply pipelining in every repository function that writes more than two keys. Measure before/after with `Date.now()` in dev — the difference will be immediately visible.

---

### Pitfall 7: `findTokenByGameAndPlayer` Full Table Scan — Silent O(n) Redis Scan

**What goes wrong:** `findTokenByGameAndPlayer` currently iterates `playerTokens.forEach(...)` — a full scan of an in-memory Map. With Redis, the equivalent is `SCAN 0 MATCH token:*` + `HGETALL` on each key until a match is found. This is `O(n)` on the number of active tokens. Worse, if implemented with `KEYS *` (a blocking command), it halts Redis entirely for the duration.

`findTokenByGameAndPlayer` is called in `kickPlayer`, `requestRematch`, `acceptRematch`, `denyRematch`, and `deleteTokensByGame`. These are low-frequency paths, but they are still write paths where high latency is noticeable.

**Prevention:** Add a reverse-lookup key at token creation time: `game:{gameId}:player:{playerIndex}:token → <tokenValue>`. This makes lookup O(1):

```ts
// On setPlayerToken:
await redis.set(`game:${meta.gameId}:player:${meta.playerIndex}:token`, token);
// On findTokenByGameAndPlayer:
const token = await redis.get(`game:${gameId}:player:${playerIndex}:token`);
```

Include this key in `getGameKeys(gameId)` so it is expired/deleted atomically with the rest.

**Phase assignment:** Implement the reverse-lookup index in the phase that migrates `playerToken.service.ts`. Retrofit later is disruptive — every `setPlayerToken` call must write the index atomically with the token.

---

### Pitfall 8: SSE Initial State Read After Redis Write — Stale Read on Same Request

**What goes wrong:** The SSE route (`/api/[gameId]/events`) reads the game immediately after authentication: `getGameById({ id: gameId })`. In the in-memory model, write and read are synchronous — by the time `createGame` returns, the game is in the Map. With Redis, writes are async. A fast client that opens the SSE connection while the `createGame` HTTP response is still in-flight may read the game before it is committed to Redis.

**Why it happens:** The client-side create flow is: POST `/api/create` → navigate to `/lobby` → mount `GameSSEProvider` → open SSE. The POST awaits the Redis write, but network and client-side navigation can be faster than expected in certain conditions (local dev).

**Prevention:** The SSE route already guards with `if (game)` before sending the initial `game-state` event — so the worst case is the client starts with no initial state and waits for the first broadcast. Ensure `getGameById` returning `null` is handled gracefully (it already is in the current code). The real risk is if `createGame` returns a success response before the Redis write completes — so the repository must `await` all Redis writes before returning.

**Phase assignment:** Audit every repository function to ensure all `await` chains are correct and no fire-and-forget writes exist.

---

### Pitfall 9: `deleteGame` Without Deleting All Related Keys — Memory Leak via Orphaned Keys

**What goes wrong:** Currently `deleteGame` calls `games.delete(gameId)` — one operation deletes everything. With split keys, a `del game:{id}:meta` that forgets `game:{id}:players` or `game:{id}:rounds` leaves orphaned data. This is the same structural risk as Pitfall 2 but for explicit deletion rather than TTL.

`deleteGame` is called from: the 30-second disconnect cleanup timer in the SSE route, `leaveGame` (OWNER role), `acceptRematch`/`executeRematch`. Each call site must delete all keys.

**Prevention:** `deleteGame` must be the sole function that knows which keys belong to a game. Use `DEL` with multiple keys in one command or a pipeline:

```ts
export const deleteGame = async ({ gameId }: { gameId: string }): Promise<void> => {
  const keys = getGameKeys(gameId); // canonical key list
  if (keys.length > 0) {
    await redis.del(...keys);
  }
};
```

`getGameKeys` is the same function used for TTL application (Pitfall 2). There is one canonical list of keys per game and it must be maintained in one place.

**Phase assignment:** Define `getGameKeys` in the same phase as the initial key schema design. Never let individual service functions construct key names in isolation.

---

## Minor Pitfalls

---

### Pitfall 10: Key Naming Collisions from Inconsistent Prefixes

**What goes wrong:** Different developers (or different phases of work) invent slightly different key schemas: `game:{id}`, `games:{id}`, `g:{id}`. When one service uses `game:{id}:meta` and another uses `games:{id}:meta`, keys are never found.

**Prevention:** Define all key constructors in one file (`src/server/models/redis.keys.ts`) as named functions:

```ts
export const gameMetaKey = (gameId: string) => `rps:game:${gameId}:meta`;
export const gamePlayersKey = (gameId: string) => `rps:game:${gameId}:players`;
```

The `rps:` namespace prefix also prevents collisions if Redis is shared with other applications.

**Phase assignment:** Define all key constructors before writing any Redis reads or writes. This is the first file created in the migration.

---

### Pitfall 11: Skipping Error Handling for Redis Unavailability

**What goes wrong:** If Redis is unavailable, every `await redis.get(...)` throws. Without a try-catch at the repository layer, the error bubbles to the route handler. The current `handleApiError` in `capture-error.ts` catches unknown errors and returns 500 — but Sentry capture on every Redis timeout would create alert noise and obscure real bugs.

**Prevention:** Wrap Redis calls at the service layer. Let `ApiError` propagate to the route; catch and rethrow Redis-specific errors (`ReplyError`, `MaxRetriesPerRequestError`) with meaningful messages. Set `maxRetriesPerRequest: 3` on the ioredis client to avoid infinite hangs.

**Phase assignment:** Add Redis-specific error handling when the first service is migrated. Do not defer to a cleanup phase.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|---|---|---|
| Redis client setup | Hot-reload connection leak (Pitfall 1) | `globalThis` singleton, implement first |
| Key schema design | Key naming collisions (Pitfall 10) | Define `redis.keys.ts` as first file |
| `playerToken.service.ts` migration | HMAC secret invalidation on restart (Pitfall 5) | `PLAYER_TOKEN_SECRET` env var, hard prerequisite |
| `game.service.ts` migration | Type mismatch on deserialization (Pitfall 4) | Explicit deserializer functions with unit tests |
| `playerToken.service.ts` migration | O(n) token scan (Pitfall 7) | Reverse-lookup index on `setPlayerToken` |
| `game.repository.ts → submitMove` | Concurrent move race condition (Pitfall 3) | Lua script or WATCH/MULTI/EXEC |
| `finished` status transition | Split-key partial TTL expiry (Pitfall 2) | MULTI/EXEC pipeline for all key TTLs |
| `deleteGame` call sites | Orphaned keys on deletion (Pitfall 9) | Canonical `getGameKeys()`, DEL multiple keys |
| Any multi-key repository write | Latency from sequential round-trips (Pitfall 6) | Pipeline all writes in one repository function |
| SSE route initial state read | Stale read if write not yet committed (Pitfall 8) | Ensure repository awaits all Redis writes before returning |

---

## Sources

- Direct codebase analysis: `src/server/services/playerToken.service.ts` — `SERVER_SECRET = crypto.randomBytes(32)` module-level initialization
- Direct codebase analysis: `src/server/repositories/game.repository.ts` — `submitMove` read-mutate-in-place pattern
- Direct codebase analysis: `src/server/services/playerToken.service.ts` — `findTokenByGameAndPlayer` full Map scan
- Direct codebase analysis: `src/app/api/[gameId]/events/route.ts` — synchronous `getGameById` after SSE connect
- ioredis documentation: Pipeline and transaction semantics (`MULTI/EXEC`)
- Next.js documentation: Recommended `globalThis` pattern for database client singletons in development HMR
- Redis documentation: `EXPIRE` atomicity guarantees — each command is atomic; multiple commands are not
