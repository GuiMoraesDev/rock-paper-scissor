# Technology Stack — Redis Migration

**Project:** Rock Paper Scissors — Redis Migration (v1.0)
**Researched:** 2026-04-23
**Confidence:** MEDIUM — ioredis version verified from npm knowledge (cutoff Aug 2025); Next.js singleton pattern is a well-established community convention; no external tools were accessible to pull live npm metadata.

---

## Packages to Add

### Runtime Dependency

| Package | Version | Purpose | Why |
|---------|---------|---------|-----|
| `ioredis` | `^5.4.2` | Redis client | Already decided. Mature, full-featured, has built-in TypeScript types since v5. No separate `@types/ioredis` needed. Supports pipelining, Lua scripting, cluster, Sentinel — all safe to ignore for this scope but good to have. |

### No Additional Dev Dependencies Needed

`ioredis` ships with its own `.d.ts` declarations in the npm package itself (since v5). No `@types/ioredis` required. Node.js 24 is already in use — ioredis has no peer dependency concerns here.

---

## Installation

```bash
npm install ioredis
```

That is the only install command needed for this milestone.

---

## Packages to Explicitly NOT Add

| Package | Why Not |
|---------|---------|
| `redis` (npm) | Different client; ioredis is already decided |
| `@upstash/redis` | Designed for HTTP-based serverless Redis (Upstash-only); we use a real Redis instance with persistent TCP connections |
| `@redis/client` | Node.js v4 official client; different API surface; ioredis is already decided |
| `ioredis-mock` | Test utility for mocking Redis; this milestone is migrating real infrastructure, not a library — integration tests should run against a real Redis (e.g. Docker) |
| `bull` / `bullmq` | Job queue libraries; not needed for this milestone |
| `redis-om` | ORM-style abstraction over Redis; the PROJECT.md requires explicit split-key data modeling, which an ORM would obscure |

---

## Connection Singleton Pattern for Next.js

### The Problem

Next.js dev mode (Turbopack + hot module replacement) re-evaluates module files on every save. A naively exported `new Redis()` at module scope would create a new TCP connection on every hot-reload cycle, exhausting the Redis `maxclients` limit quickly in development.

This is the same problem that affects Prisma/MongoDB clients in Next.js and has a canonical solution: stash the client on the Node.js global object, which survives HMR.

### The Pattern

Create `src/server/redis/client.ts`:

```typescript
import Redis from "ioredis";

// Extend NodeJS global type to hold the singleton
declare global {
  // eslint-disable-next-line no-var
  var __redis: Redis | undefined;
}

const createRedisClient = (): Redis => {
  return new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    lazyConnect: false,
  });
};

// In production: always create fresh (process doesn't hot-reload)
// In development: reuse the singleton from globalThis to survive HMR
export const redis: Redis =
  process.env.NODE_ENV === "production"
    ? createRedisClient()
    : (globalThis.__redis ?? (globalThis.__redis = createRedisClient()));
```

Key points:
- `globalThis.__redis` is the HMR-safe singleton slot. It survives module re-evaluation.
- Production creates a new client per process start (normal), no global needed.
- `lazyConnect: false` means the connection is established immediately so the first request does not pay connection latency.
- `maxRetriesPerRequest: 3` prevents a Redis blip from hanging a request indefinitely.

### TypeScript Declaration File

Add `src/@types/global.d.ts` (or extend the existing `@types` directory):

```typescript
import type Redis from "ioredis";

declare global {
  var __redis: Redis | undefined;
}
```

This keeps the global augmentation out of the client file itself and makes the pattern consistent with how the project already uses `src/@types/`.

---

## Environment Configuration

### Required Variable

```
REDIS_URL=redis://localhost:6379
```

Add to:
- `.env.local` for local development (not committed)
- `.env.example` with placeholder value (committed as documentation)
- Production deployment environment (Fly.io / Railway / Vercel / etc.)

### No .env Schema Library Needed

The project does not currently use a runtime env-schema validator (e.g. `@t3-oss/env-nextjs`, `envalid`). Introducing one is out of scope for this milestone. A simple `??` fallback in the client is sufficient:

```typescript
process.env.REDIS_URL ?? "redis://localhost:6379"
```

If `REDIS_URL` is absent in production, ioredis will attempt `localhost:6379` and fail fast — which is preferable to a silent misconfiguration that goes undetected.

---

## Integration with Existing Service Layer

The migration targets exactly two model files. The service layer does not change its public API — only the implementation inside each service function changes.

| Current | After migration |
|---------|----------------|
| `games.model.ts` exports `Map<gameId, Game>` | Replaced by `redis` client calls (HSET, HGET, DEL, EXPIRE) |
| `playerTokens.model.ts` exports `Map<Token, PlayerMeta>` | Replaced by `redis` client calls (SET with EX, GET, DEL, SCAN) |
| Service functions are synchronous | Service functions become `async` — all callers (repositories) must `await` |

### Async Propagation

This is the most pervasive change. The existing service signatures are synchronous:

```typescript
// Before
export const getGameById = ({ id }: Pick<Game, "id">): Game | undefined => { ... }

// After
export const getGameById = ({ id }: Pick<Game, "id">): Promise<Game | undefined> => { ... }
```

Every repository function that calls a service becomes async, and every route handler that calls a repository must `await`. This is mechanical but affects every file in `src/server/repositories/` and `src/app/api/`. Plan accordingly — this is a project-wide change, not a localized one.

### findTokenByGameAndPlayer Scan Pattern

The current `findTokenByGameAndPlayer` iterates a `Map` synchronously. In Redis, the equivalent requires either:
1. A secondary index key: `token:game:{gameId}:player:{playerIndex}` → token value (recommended, O(1))
2. `SCAN` with a pattern: expensive and not recommended at scale

Use option 1: store a reverse-lookup key alongside each token entry during `setPlayerToken`.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Redis client | `ioredis` | `redis` (npm v4) | Already decided; ioredis has better TypeScript DX and more complete API surface |
| Connection pattern | `globalThis` singleton | Module-level `new Redis()` | Module-level gets re-created on every hot-reload in dev; exhausts connections |
| Type declarations | Built-in (ioredis ships types) | `@types/ioredis` | `@types/ioredis` is deprecated; ioredis v5+ ships its own declarations |
| Env validation | Inline fallback | `@t3-oss/env-nextjs` | Out of scope; project does not currently use env validation |

---

## Confidence Assessment

| Claim | Confidence | Notes |
|-------|------------|-------|
| ioredis v5 ships built-in TypeScript types | HIGH | Documented in ioredis repo; `@types/ioredis` package on npm has been deprecated and points to ioredis v5 |
| ioredis latest stable is 5.x | MEDIUM | 5.3.x was latest as of Aug 2025 knowledge cutoff; minor patch versions may have advanced — pin to `^5.4.2` or verify with `npm show ioredis version` before install |
| globalThis HMR singleton pattern | HIGH | Canonical Next.js community pattern, documented in Next.js docs for database clients and widely replicated |
| No `@upstash/redis` needed | HIGH | @upstash/redis uses HTTP fetch, not TCP; incompatible with a real Redis server |
| Async propagation is project-wide | HIGH | JavaScript async is contagious; every synchronous Map call that becomes a Redis call pulls async through its entire call chain |

---

## Sources

- ioredis npm page and GitHub README (https://github.com/luin/ioredis) — types, API, connection options (MEDIUM confidence, verified from training knowledge cutoff Aug 2025)
- Next.js docs: "Instantiating database clients" (https://nextjs.org/docs/app/building-your-application/configuring/environment-variables) — globalThis singleton pattern (HIGH confidence, canonical Next.js guidance)
- Existing codebase: `src/server/models/`, `src/server/services/`, `src/@types/` — integration points confirmed by code inspection (HIGH confidence)
