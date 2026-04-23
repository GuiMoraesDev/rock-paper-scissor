# Phase 1: Environment Setup - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-23
**Phase:** 01-environment-setup
**Areas discussed:** Secret format (including startup validation behavior)

---

## Secret Format

| Option | Description | Selected |
|--------|-------------|----------|
| Hex string | `openssl rand -hex 32` → 64-char string, decoded with `Buffer.from(secret, 'hex')` | ✓ |
| Base64 string | `openssl rand -base64 32` → 44-char string, decoded with `Buffer.from(secret, 'base64')` | |
| Raw string | Use string directly as HMAC key — no decoding, no entropy guarantee | |

**User's choice:** Hex string
**Notes:** Most common in Node.js HMAC examples; easy to generate; human-readable length.

---

## Missing Secret Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Throw at module load | Check at import time — server won't start if missing | ✓ |
| Throw at first token creation | Only fails when `createPlayerToken()` is first called | |
| Fall back to random bytes | Restore current behavior as a fallback (defeats INFRA-04 purpose) | |

**User's choice:** Throw at module load
**Notes:** Fast feedback, safe for production.

---

## Startup Length Validation

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — validate 64 chars | Throw at startup if hex string is wrong length | ✓ |
| No — trust developer | Skip validation, simpler code | |

**User's choice:** Yes — validate exactly 64 hex characters at startup
**Notes:** Prevents subtle HMAC weakening from short secrets.

---

## Claude's Discretion

- Docker Compose configuration details (image version, port, volume)
- Whether to include `REDIS_URL` in `.env.example`

## Deferred Ideas

None.
