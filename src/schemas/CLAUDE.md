# Schemas

Zod validation schemas shared between client forms and API routes. Form schemas are consumed via `zodResolver` with `react-hook-form`; API route schemas are used to parse and validate request bodies server-side.

## Structure

Each schema lives in its own folder with a co-located unit test:

```
schemas/
├── createGame/   — form + API route (/api/create)
├── joinGame/     — form + API route (/api/join)
├── cardBack/     — shared field of createGame and joinGame
├── addAI/        — API route (/api/[gameId]/lobby/add-ai)
├── makeMove/     — API route (/api/[gameId]/game/move)
├── submitTimeout/ — API route (/api/[gameId]/game/timeout)
└── sendReaction/ — API route (/api/[gameId]/reactions)
```

## Conventions

- Each file exports the schema (e.g. `createGameSchema`) and its inferred type (e.g. `CreateGameSchemaProps`).
- Inferred types use `z.infer<typeof schema>` and are named `<PascalCaseName>SchemaProps`.
- Error messages are user-facing strings — keep them in the schema, not in the component.

## Testing

- Tests are pure Vitest (no Testing Library) — schemas have no JSX, so no `render` needed.
- Use `schema.safeParse(...)` and assert on `result.success` and `result.error?.issues[0].message`.
- Cover: valid input, each validation boundary (min, max, exact length), enum values, and any transforms.
