# Phase 3 Summary — Async services and explicit write-back

**Completed:** 2026-12-22 · **Requirements:** SVC-01, FIX-01, TEST-01

## Delivered
- `game.service.ts` async; `getGameById` returns a `structuredClone`; new `updateGame({ gameId, mutate })`; `hasGame`/`deleteGame` take objects; `generateGameId` awaits `isUnique`; `getGameCount` deleted.
- `authenticatePlayer`/`authenticateSSE` async. All repositories async; mutations run inside `updateGame`, side effects outside `mutate`. All 13 routes await.
- FIX-01: `executeRematch` stores the new game after the token ids are assigned.
- Tests: `game.service.test.ts` and repository tests for lobby, join, game and rematch (real services, monitoring mocked).

## Deviation
- First e2e run was flaky: two concurrent moves interleaved across the awaits in `updateGame` and one was lost. `updateGame` now reads, mutates and writes the Map synchronously; a concurrent-update test pins the invariant. Phase 4 keeps it with the Lua compare-and-set.
