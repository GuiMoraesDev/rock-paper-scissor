# Phase 5 Summary — Tokens in Redis

**Completed:** 2026-12-22 · **Requirements:** SVC-04, SVC-05 (tokens half), FIX-02

## Delivered
- `playerToken.service.ts` on Redis: `token:{t}` hash + `game:{id}:tokens` set, written in one MULTI with the active TTL; set-based `findTokenByGameAndPlayer` / `deleteTokensByGame`; `deletePlayerToken({ token, gameId })`.
- `verifyToken` async; signature length checked before `timingSafeEqual`, so a malformed token gets 401 (FIX-02).
- `updateGame` calls `refreshGameTTL` when a game is finished, so its tokens drop to 300s; `markGameAbandoned` covers tokens too.
- Deleted `playerTokens.model.ts`, `getActiveConnectionCount`, both `forEach` scans and the remaining comments in the service; the abandoned-game timer reports failures through `captureError`.

## Known limitation
Token hashes get the 3600s TTL when created and are only shortened on finish or abandon. A game still being played more than an hour after a player joined would lose that player's token.

## Verification
129/129 unit, types, lint, build, e2e 5/5 twice (retries off) against docker Redis; every key in Redis carried a TTL.
