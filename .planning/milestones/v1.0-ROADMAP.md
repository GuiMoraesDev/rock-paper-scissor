# Roadmap: Rock Paper Scissors — Redis Migration (v1.0)

## Overview

This milestone builds the Redis infrastructure layer that all future migration phases depend on. Phase 1 establishes environment prerequisites — stable token secrets and a one-command local Redis — so nothing downstream is brittle. Phase 2 lays the actual Redis code: a HMR-safe client singleton, a canonical key schema, typed serializers with tests, and a pipelined TTL helper. No existing files are touched; both phases are purely additive.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Environment Setup** - Stable token secret env var and one-command local Redis via Docker
- [x] **Phase 2: Redis Infrastructure** - HMR-safe Redis client, canonical key schema, typed serializers, and atomic TTL helper

## Phase Details

### Phase 1: Environment Setup
**Goal**: The development environment is fully prepared for Redis — tokens survive restarts and a local Redis instance starts with one command
**Depends on**: Nothing (first phase)
**Requirements**: INFRA-04, INFRA-06
**Success Criteria** (what must be TRUE):
  1. Running `docker compose up` starts a Redis instance accessible on the expected port — no manual Redis installation required
  2. `PLAYER_TOKEN_SECRET` is defined in `.env.local` (and `.env.example`) and read by the HMAC signing code at startup — not generated at runtime
  3. Restarting the Next.js dev server does not invalidate existing player tokens (verified by creating a token, restarting, and validating the same token)
**Plans:** 1 plan

Plans:
- [x] 01-01-PLAN.md — Stable token secret env var, env validation guards with tests, Docker Compose Redis sidecar

### Phase 2: Redis Infrastructure
**Goal**: A fully tested, type-safe Redis foundation exists — client, key schema, serializers, and TTL helper — ready for service-layer migration
**Depends on**: Phase 1
**Requirements**: INFRA-01, INFRA-02, INFRA-03, INFRA-05
**Success Criteria** (what must be TRUE):
  1. Importing the Redis client in any API route does not leak connections on Next.js hot-reload (verified by watching connection count across multiple HMR cycles)
  2. All Redis key names used anywhere in the codebase are imported from `redis/keys.ts` — no hardcoded key strings exist outside that file
  3. Unit tests for serializers pass for all edge cases: `null`, `false`, `0`, and empty strings round-trip correctly through serialize → deserialize
  4. Calling `refreshGameTTL` with a valid game ID issues a single pipelined `EXPIRE` command for every game key atomically — no partial TTL state is possible
**Plans:** 1 plan

Plans:
- [x] 02-01-PLAN.md — ioredis singleton, key builders, game and player-meta serializers, refreshGameTTL

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Environment Setup | 1/1 | Complete | 2026-12-22 |
| 2. Redis Infrastructure | 1/1 | Complete | 2026-12-22 |
