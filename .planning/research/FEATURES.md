# Feature Landscape: Redis Data Modeling for Game State

**Domain:** Multiplayer real-time game state persistence (Redis split-key decomposition)
**Researched:** 2026-04-23
**Confidence:** HIGH — based on direct codebase analysis of `Game` type, all repositories, all mutation patterns, and established Redis data-modeling principles

---

## Game Object Field Inventory

The canonical `Game` type (from `src/@types/game.types.ts`):

```
id:                  string           — game identifier (6-char uppercase)
rounds:              number           — total rounds (e.g. 3, 5, 7)
currentRound:        number           — 1-indexed active round
players:             ServerPlayer[]   — max 2 entries, index 0 = OWNER, index 1 = GUEST/AI
  .id                string           — playerToken or "ai-bot"
  .name              string           — display name (max 20 chars)
  .ready             boolean
  .move              Move | null      — "rock" | "paper" | "scissors" | null
  .score             number
roundResults:        RoundResult[]    — one entry appended per completed round
  .round             number
  .moves             [Move, Move]
  .winner            "player1" | "player2" | "draw"
status:              "waiting" | "ready" | "playing" | "round-result" | "finished"
winner?:             "player1" | "player2" | "draw"
rematchRequestedBy?: number           — 0 or 1 (playerIndex)
aiDifficulty?:       "easy" | "normal" | "hard"
aiMoveHistory?:      Move[]           — cross-rematch accumulator for "hard" difficulty
```

The canonical `PlayerMeta` type (from `playerTokens.model`):
```
gameId:        string
playerIndex:   number (0 or 1)
role:          "OWNER" | "GUEST"
```

---

## Table Stakes: Redis Key Decomposition

### Key Category 1: Game Metadata Hash

**Redis type:** Hash
**Key:** `game:{gameId}:meta`
**Fields:**

| Hash Field | Game Field | Type in Redis |
|---|---|---|
| `id` | `game.id` | string |
| `rounds` | `game.rounds` | string (stored as number, parsed on read) |
| `currentRound` | `game.currentRound` | string (number) |
| `status` | `game.status` | string (enum value) |
| `winner` | `game.winner` | string or absent |
| `rematchRequestedBy` | `game.rematchRequestedBy` | string (number) or absent |
| `aiDifficulty` | `game.aiDifficulty` | string or absent |

**Operations:**
- Write: `HSET game:{gameId}:meta id {id} rounds {rounds} currentRound 1 status waiting`
- Read single field: `HGET game:{gameId}:meta status`
- Read all: `HGETALL game:{gameId}:meta`
- Update status + currentRound atomically: `HSET game:{gameId}:meta status playing currentRound 2`

**Why Hash over String:** Mutations are always field-level (status changes, currentRound increment, winner set). Hash enables targeted writes without a full read-modify-write cycle. `HGET status` is cheaper than deserializing a full JSON blob to check game status.

**Complexity:** Low — direct field mapping. Absent optional fields (`winner`, `rematchRequestedBy`, `aiDifficulty`) are handled by checking `HGET` for empty string/nil.

---

### Key Category 2: Player Hashes (one per player slot)

**Redis type:** Hash (two keys per game)
**Keys:** `game:{gameId}:player:0` and `game:{gameId}:player:1`

| Hash Field | ServerPlayer Field | Notes |
|---|---|---|
| `id` | `player.id` | playerToken string or "ai-bot" |
| `name` | `player.name` | string |
| `ready` | `player.ready` | "0" or "1" |
| `move` | `player.move` | "rock"/"paper"/"scissors" or absent/empty |
| `score` | `player.score` | string (number) |

**Operations:**
- Create player 0 on game creation: `HSET game:{gameId}:player:0 id {token} name {name} ready 0 score 0`
- Player joins (player 1): `HSET game:{gameId}:player:1 id {token} name {name} ready 0 score 0`
- Mark ready: `HSET game:{gameId}:player:{index}:ready 1` (or `HSET game:{gameId}:player:{index} ready 1`)
- Submit move: `HSET game:{gameId}:player:{index} move {move}`
- Clear moves after round: `HDEL game:{gameId}:player:0 move` + `HDEL game:{gameId}:player:1 move`
- Increment score: `HINCRBY game:{gameId}:player:{index} score 1`
- Read both players: `HGETALL game:{gameId}:player:0` + `HGETALL game:{gameId}:player:1`
- Check both moves submitted: `HEXISTS game:{gameId}:player:0 move` + `HEXISTS game:{gameId}:player:1 move`
- Kick/remove player 1: `DEL game:{gameId}:player:1`

**Why separate player keys:** Players are addressed by index independently throughout the codebase (submitMove targets `game.players[playerIndex]`, kickPlayer splices index 1 only). Separate keys allow targeted writes per player. Score increment uses `HINCRBY` — no read required.

**Complexity:** Low-Medium. The two-player maximum bounds the key count. Player existence check is `EXISTS game:{gameId}:player:1`.

---

### Key Category 3: Round Results List

**Redis type:** List
**Key:** `game:{gameId}:rounds`

Each list element is a JSON-serialized `RoundResult`:
```json
{"round":1,"moves":["rock","scissors"],"winner":"player1"}
```

**Operations:**
- Append round result: `RPUSH game:{gameId}:rounds '{"round":1,"moves":["rock","scissors"],"winner":"player1"}'`
- Read all results (for sanitizeGame / SSE broadcast): `LRANGE game:{gameId}:rounds 0 -1`
- Read last result (for round-result screen): `LINDEX game:{gameId}:rounds -1`
- Count rounds completed: `LLEN game:{gameId}:rounds`

**Why List over Set/SortedSet:** Round results are ordered by insertion (round 1 first, round N last). `RPUSH` + `LRANGE` is the natural append-and-read-all pattern. `LINDEX -1` for "last round result" is O(1). No random access by round number is needed in the codebase — all reads are `lrange 0 -1` or last-element.

**Complexity:** Low. Max list length equals `game.rounds` (bounded, e.g. 3, 5, or 7 entries). JSON serialization for each entry is small and bounded.

---

### Key Category 4: AI Move History (optional, List)

**Redis type:** List
**Key:** `game:{gameId}:ai-history`
**Present only when:** `game.aiDifficulty` is set

Each list element is a Move string: `"rock"`, `"paper"`, or `"scissors"`.

**Operations:**
- Initialize on addAIPlayer: `DEL game:{gameId}:ai-history` (or just skip — absent = empty)
- Append history on rematch (hard difficulty accumulation): `RPUSH game:{gameId}:ai-history rock paper scissors ...`
- Read history for AI move generation: `LRANGE game:{gameId}:ai-history 0 -1`

**Why List:** `aiMoveHistory` is an ordered append-only accumulator used for the "hard" AI difficulty pattern tracking across rematch games. The existing `buildAIMoveHistory` function in repositories constructs `[...past, ...current]`. In Redis: `past = LRANGE ai-history 0 -1`, `current = LRANGE rounds 0 -1` (mapped to `moves[0]`).

**Complexity:** Low. Only relevant for AI games. Absent key = empty array.

---

### Key Category 5: Player Token Hash

**Redis type:** Hash
**Key:** `token:{token}`

| Hash Field | PlayerMeta Field |
|---|---|
| `gameId` | `meta.gameId` |
| `playerIndex` | `meta.playerIndex` (string, parse to int) |
| `role` | `meta.role` — "OWNER" or "GUEST" |

**Operations:**
- Register token: `HSET token:{token} gameId {gameId} playerIndex {index} role {role}`
- Look up token: `HGETALL token:{token}` → parse to `PlayerMeta`
- Delete token (kick/leave): `DEL token:{token}`
- Delete all tokens for a game: requires a reverse index (see below)

**Why Hash over String:** Consistent with other entity keys. Enables field-level reads (`HGET token:{token} gameId` to verify gameId before loading full meta). Also self-documenting in Redis keyspace.

**Complexity:** Low for single-token operations. The `deleteTokensByGame` / `findTokenByGameAndPlayer` operations need a reverse index.

---

### Key Category 6: Game-to-Token Reverse Index (Set)

**Redis type:** Set
**Key:** `game:{gameId}:tokens`

Stores the set of token strings associated with a game.

**Operations:**
- Register: `SADD game:{gameId}:tokens {token}` (alongside `HSET token:{token} ...`)
- Delete all tokens: `SMEMBERS game:{gameId}:tokens` → batch `DEL token:{t1} token:{t2} ...` + `DEL game:{gameId}:tokens`
- Find token by player index: `SMEMBERS game:{gameId}:tokens` → `HGET token:{t} playerIndex` for each (scan is acceptable — max 2 tokens per game)

**Why Set:** `deleteTokensByGame` currently iterates the full `playerTokens` Map. In Redis, scanning all `token:*` keys to find by gameId is an anti-pattern. A game-scoped Set of token keys solves this with O(1) member addition and O(N) batch delete where N ≤ 2.

**Complexity:** Medium — requires two writes on token registration (token hash + set member) and two-step delete. But N ≤ 2 means this is always fast.

---

## TTL Strategy

### Problem: Split Keys Need Coherent Expiry

When game state is split across 6+ Redis keys per game, TTL must be applied to every key belonging to a game or orphaned keys accumulate. There are two viable approaches:

**Approach A — TTL per key on game creation (recommended)**

Apply `EXPIRE` to each key at creation time. Refresh TTL on every mutation that proves the game is alive.

| Event | TTL Action |
|---|---|
| Game created | `EXPIRE game:{gameId}:meta 3600` on all game keys |
| Any game mutation | `EXPIRE game:{gameId}:meta 3600` (optionally all keys) |
| Game finished | `EXPIRE game:{gameId}:meta 300` (5 min results window) — on all game keys |
| Rematch accepted | Delete old game keys, new game keys get full TTL |

**Why refresh only meta TTL on mutations:** The other keys (player hashes, rounds list) are only useful while meta exists. However, Redis TTL is per-key — if only `meta` has TTL, the player/rounds keys become orphans when `meta` expires. All keys must carry TTL. The practical approach is to refresh all game keys on every mutation using a pipeline:

```
PIPELINE:
  EXPIRE game:{gameId}:meta 3600
  EXPIRE game:{gameId}:player:0 3600
  EXPIRE game:{gameId}:player:1 3600
  EXPIRE game:{gameId}:rounds 3600
  EXPIRE game:{gameId}:ai-history 3600
  EXPIRE game:{gameId}:tokens 3600
```

This is 6 commands per mutation but all are O(1) and pipeline-safe. Alternatively, use a single `game:{gameId}:ttl-sentinel` String key as the only key with TTL, and pair it with a keyspace notification listener to delete all sibling keys on expiry — but this adds operational complexity (keyspace notifications must be enabled in Redis config, listener code needed). Not recommended for this milestone.

**Approach B — Explicit delete + TTL fallback (not recommended)**

Delete all keys on `leaveGame` (OWNER) or game cleanup. TTL is only a safety net for abandoned games. This requires tracking all keys per game (already solved by the `game:{gameId}:tokens` Set pattern, extended to a `game:{gameId}:keys` Set listing all key names). More complex than Approach A.

**Recommendation:** Use Approach A. Apply `EXPIRE` to all game keys in a pipeline on every write operation. The service layer (`game.service.ts` replacement) should expose a `refreshGameTTL({ gameId, ttlSeconds })` helper that pipelines all `EXPIRE` calls, called at the end of every repository action.

### TTL Values

| Game State | TTL | Rationale |
|---|---|---|
| Active game (any non-finished status) | 3600s (1 hour) | Generous for slow human games; abandoned games expire cleanly |
| Finished game | 300s (5 min) | Results screen window from PROJECT.md requirement |
| Player tokens | Same as parent game | Token without game is useless; delete on game cleanup, expire with game |
| AI history | Same as parent game | Not useful beyond rematch window |

**Token TTL coherence:** Token keys (`token:{token}`) must carry the same TTL as the game they belong to. When a game finishes and its TTL is reduced to 300s, all corresponding token keys should also be re-expired to 300s.

---

## Read Patterns per Repository Operation

| Repository Action | Redis Reads | Redis Writes |
|---|---|---|
| `createGame` | — | `HSET meta` + `HSET player:0` + `HSET token:{t}` + `SADD tokens` + `EXPIRE` ×5 |
| `joinGame` | `HGET meta status` (verify waiting) | `HSET player:1` + `HSET token:{t}` + `SADD tokens` + `HSET meta status ready` + `EXPIRE` ×5 |
| `getGameById` | `HGETALL meta` + `HGETALL player:0` + `HGETALL player:1` + `LRANGE rounds 0 -1` + (if AI) `LRANGE ai-history 0 -1` | — |
| `markPlayerReady` | `HGETALL` (full game read) | `HSET player:{i} ready 1` + (if all ready) `HSET meta status playing` + `EXPIRE` ×5 |
| `addAIPlayer` | `HGET meta status` + `EXISTS player:1` | `HSET player:1` + `HSET meta aiDifficulty {d}` + `EXPIRE` ×5 |
| `kickPlayer` | `SMEMBERS tokens` + `HGET token:{t} playerIndex` | `DEL player:1` + `DEL token:{t}` + `SREM tokens {t}` + `EXPIRE` ×4 |
| `leaveGame` (OWNER) | — | `DEL game:{gameId}:*` (all keys) + `SMEMBERS/DEL token keys` |
| `leaveGame` (GUEST) | — | `DEL player:1` + `DEL token:{t}` + `SREM tokens {t}` + `HSET meta status waiting` + `EXPIRE` ×4 |
| `submitMove` | `HGETALL` (full game read) | `HSET player:{i} move {m}` + (if round complete) `RPUSH rounds {result}` + `HSET player:0 move ""` + `HSET player:1 move ""` + `HSET meta status` + `HINCRBY player:{winner} score 1` + `EXPIRE` ×5 |
| `advanceToNextRound` | `HGETALL` (full game read) | `HSET meta status playing currentRound N` + `HDEL player:0 move` + `HDEL player:1 move` + `EXPIRE` ×5 |
| `requestRematch` (AI) | `HGETALL` (full game read) | Create new game keys + `DEL` all old game keys |
| `requestRematch` (human) | `HGETALL meta` | `HSET meta rematchRequestedBy {i}` + `EXPIRE` ×5 |
| `acceptRematch` | `HGETALL` (full game read) | Create new game keys + `DEL` all old game keys |
| `denyRematch` | `HGET meta rematchRequestedBy` | `HDEL meta rematchRequestedBy` + `EXPIRE` ×5 |
| `authenticatePlayer` | `HGETALL token:{t}` + `EXISTS meta` | — |
| `deleteTokensByGame` | `SMEMBERS game:{gameId}:tokens` | `DEL token:{t1}` + `DEL token:{t2}` + `DEL game:{gameId}:tokens` |
| `findTokenByGameAndPlayer` | `SMEMBERS game:{gameId}:tokens` → `HGET token:{t} playerIndex` ×N | — |

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Single JSON Blob (God Object)

**What:** `SET game:{gameId} '{"id":"...","players":[...],"roundResults":[...]}'`
**Why bad:** Every field mutation requires a full read-modify-write cycle. The entire `Game` object must be deserialized, mutated in JavaScript, and re-serialized on every `HSET` equivalent. This negates Redis's key advantage of field-level atomic writes. JSON blobs also prevent `HINCRBY` for score, `RPUSH` for round results, and `HDEL` for move clearing. It is also a race condition surface: two concurrent requests (player 0 submits move, player 1 submits move simultaneously) both read the same blob and last-write-wins silently drops one move.
**Instead:** Split into Hash + List + Hash as described above.

### Anti-Pattern 2: Scan-Based Token Lookup

**What:** `SCAN 0 MATCH token:* COUNT 100` → iterate all token keys to find by gameId
**Why bad:** SCAN is O(N) over the keyspace. In production with many concurrent games it blocks the event loop (Redis is single-threaded). The existing `findTokenByGameAndPlayer` and `deleteTokensByGame` do this today via Map iteration — acceptable in-memory, unacceptable in Redis.
**Instead:** Use the `game:{gameId}:tokens` reverse index Set (Key Category 6 above).

### Anti-Pattern 3: TTL Only on the Metadata Key

**What:** Apply `EXPIRE` only to `game:{gameId}:meta` and rely on it as a sentinel
**Why bad:** When `meta` expires, `player:0`, `player:1`, `rounds`, `ai-history`, and `tokens` keys remain until Redis maxmemory eviction or manual cleanup. On a busy server with many completed games these accumulate indefinitely. Keyspace notification-based cleanup works but requires enabling `notify-keyspace-events` in Redis config and maintaining a subscriber — operational overhead.
**Instead:** Expire all keys belonging to a game in the same pipeline call.

### Anti-Pattern 4: Storing Moves in the Round Results List Before Both Players Submit

**What:** Writing a partial round result (one move) to the list and updating it later
**Why bad:** Redis Lists are append-only (no update-by-index). Updating an element requires `LSET` which is O(N). The existing game logic holds moves in player state (`player.move`) until both have submitted, then resolves the round. This pattern must be preserved in Redis: moves live in `game:{gameId}:player:{i}` Hash fields until round completion, then a resolved `RoundResult` is appended to the list.
**Instead:** Only `RPUSH` to the rounds list when both moves are in and the round is resolved.

### Anti-Pattern 5: Storing Non-Serializable State in Redis

**What:** Attempting to store SSE `ReadableStreamController` or `NodeJS.Timeout` in Redis
**Why bad:** These are process-local runtime objects with no serializable representation. PROJECT.md explicitly excludes `connections.model.ts` and `disconnectTimers.model.ts` from this migration.
**Instead:** Keep these in the existing in-memory Maps. The Redis migration targets only `games.model.ts` and `playerTokens.model.ts`.

### Anti-Pattern 6: Using a Sorted Set for Round Results

**What:** `ZADD game:{gameId}:rounds {roundNumber} '{"moves":...}'`
**Why bad:** Round results are always appended in order and always read in full (`LRANGE 0 -1`). Sorted Set adds complexity (score = round number) without benefit — `LRANGE` already returns elements in insertion order. The only benefit of Sorted Set would be random-access by round number, which no current read path requires.
**Instead:** List with `RPUSH` + `LRANGE 0 -1`.

---

## Table Stakes vs Differentiators

### Table Stakes (required for correct behavior)

| Feature | Why Required | Complexity | Notes |
|---|---|---|---|
| Game metadata as Hash (`game:{gameId}:meta`) | Status, currentRound, winner mutations are frequent and field-targeted | Low | Direct field mapping from Game type |
| Player state as Hash per slot (`game:{gameId}:player:{i}`) | Score uses `HINCRBY`; move uses `HDEL`; ready uses `HSET` | Low | Separate keys for independent player mutations |
| Round results as List (`game:{gameId}:rounds`) | Append-only, always read in full, ordered by round | Low | JSON-serialize each RoundResult entry |
| Player tokens as Hash (`token:{token}`) | `getPlayerMeta` is called on every authenticated request | Low | Three small fields |
| Game-to-token reverse index as Set (`game:{gameId}:tokens`) | `deleteTokensByGame` and `findTokenByGameAndPlayer` need O(1) lookup | Medium | Two writes per token registration |
| TTL on all game keys via pipeline | Prevent key accumulation from abandoned/finished games | Medium | Refresh TTL on every mutation; reduce to 300s on finish |

### Differentiators (optional, improves correctness or performance)

| Feature | Value | Complexity | Notes |
|---|---|---|---|
| `HINCRBY` for score increment | Atomic increment without read; safe under concurrent requests | Low | Replace `game.players[i].score++` pattern |
| `HEXISTS` for move check | Check if both players have submitted without full HGETALL | Low | `submitMove` checks `player1Move && player2Move` — optimize to two HEXISTS |
| Pipeline all TTL refreshes in single round-trip | Reduces 5 EXPIRE calls to 1 pipeline | Low | Wrap in `refreshGameTTL` helper |
| Lua script for atomic move resolution | Read both player moves + resolve + write result atomically | High | Only needed if concurrent move submission is a real race risk; not required for v1 |

### Anti-Features (explicitly avoid)

| Anti-Feature | Why Avoid | What to Do Instead |
|---|---|---|
| Single JSON blob for Game | Full read-modify-write on every mutation; race conditions | Split into Hash + List + Hash |
| Keyspace notification TTL cleanup | Requires Redis config change; subscriber process needed | Apply EXPIRE to all keys per game on every write |
| Redis Pub/Sub for SSE fan-out | Out of scope per PROJECT.md; adds consumer management complexity | SSE remains single-instance for this milestone |
| Hash for round results | Would require HSET with round number as field; no natural "read all in order" | Use List (RPUSH + LRANGE) |
| Persisting AI move history cross-game in Redis | `aiMoveHistory` accumulates in rematch flow; already stored on the new game object post-rematch | Pass at rematch creation time; do not maintain a cross-game history key |

---

## Feature Dependencies

```
game:{gameId}:tokens (Set)
  → depends on: game:{gameId}:meta (game must exist before tokens registered)
  → required by: findTokenByGameAndPlayer, deleteTokensByGame

game:{gameId}:player:1
  → depends on: game:{gameId}:player:0 (player 0 must exist; game was created)
  → optional: absent until join or addAIPlayer

game:{gameId}:ai-history
  → depends on: game.aiDifficulty set (only created when AI player added)
  → optional: absent for human-vs-human games

TTL refresh
  → depends on: all game keys must exist before EXPIRE called on them
  → pattern: create all keys first in pipeline, then EXPIRE in same pipeline
```

---

## Key Naming Convention

```
game:{GAMEID}:meta           — Hash: game metadata (status, rounds, currentRound, winner, etc.)
game:{GAMEID}:player:0       — Hash: player 0 state (id, name, ready, move, score)
game:{GAMEID}:player:1       — Hash: player 1 state (id, name, ready, move, score)
game:{GAMEID}:rounds         — List: resolved RoundResult objects (JSON strings)
game:{GAMEID}:ai-history     — List: AI move strings, only for AI games
game:{GAMEID}:tokens         — Set: token strings belonging to this game (reverse index)
token:{TOKEN}                — Hash: PlayerMeta (gameId, playerIndex, role)
```

`{GAMEID}` = 6-char uppercase alphanumeric (e.g. `AB3K9Z`)
`{TOKEN}` = base64url-encoded payload + "." + HMAC signature

---

## MVP Recommendation

Build in this order:

1. **Game metadata Hash + Player Hashes** — covers game lifecycle and all status transitions. Unblocks every repository that reads `getGameById`.
2. **Round results List** — covers `submitMove` and `advanceToNextRound`. JSON-serialize `RoundResult` entries.
3. **Token Hash + reverse Set** — covers `authenticatePlayer`, `authenticateSSE`, `deleteTokensByGame`, `findTokenByGameAndPlayer`.
4. **TTL pipeline helper** — apply uniform TTL across all game keys. Single `refreshGameTTL` function called at the end of every repository function.
5. **AI move history List** — covers AI difficulty tracking. Lowest priority; absent key already equals empty array.

Defer: Lua atomic move resolution (not required for single-instance correctness; concurrent move race is unlikely and already handled by game status check).

---

## Sources

- Direct analysis of `src/@types/game.types.ts` — authoritative `Game` and `PlayerMeta` types
- Direct analysis of all five repositories (`create`, `join`, `lobby`, `game`, `rematch`) — all mutation patterns
- Direct analysis of `src/server/services/game.service.ts` and `playerToken.service.ts` — current service contracts
- `src/server/utils/sanitize-game.ts` — fields consumed by SSE broadcast (what `getGameById` must reconstruct)
- `.planning/PROJECT.md` — TTL requirement (5-min post-finish), ioredis constraint, god-object prohibition
- Redis documentation principles: Hash for structured mutable records, List for ordered append-only sequences, Set for unordered membership, HINCRBY for atomic increments, EXPIRE per-key TTL semantics (HIGH confidence — stable Redis fundamentals)
