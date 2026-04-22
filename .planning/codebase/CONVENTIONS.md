# Conventions

**Analysis Date:** 2026-04-22

## TypeScript

- Use `type` over `interface` for all type definitions.
- Import types with `import type` syntax: `import type { GameState } from "@/@types/game.types"`.
- No inline types on function signatures — declare a named `type` for params and non-primitive returns, immediately before first usage.
- Each type is declared immediately before its first usage, not grouped at the top of the file.
- Prefer `type Props = ComponentProps<"element"> & { ... }` for React component props.
- Infer Zod schema types with `z.infer<typeof schema>` and name them `<PascalCaseName>SchemaProps`.
- Never export anything not used outside the file.

## Naming

- **Files:** PascalCase for components (`LobbyView.tsx`), camelCase for hooks (`useMarkPlayerReadyMutation.ts`), kebab-case suffixes for domain modules (`lobby.api.ts`, `game.service.ts`).
- **Components:** PascalCase (`LobbyView`, `ReadyButton`, `GamePlay`).
- **Hooks:** prefix `use`, verb-noun pattern — `useMarkPlayerReadyMutation`, `useCreateGameValidation`, `useLeaveGameMutation`.
- **Functions:** all names must start with a verb — `createGame`, `markPlayerReady`, `startNextRound`, `handleCopyGameCode`.
- **Types:** PascalCase — `GameState`, `RoundResult`, `PlayerMeta`.
- **Context named functions:** verb-based, communicate intent — `markRematchSent`, `markRematchCancelled`, `setGameNotFound`. Never expose raw setState through context.

## Function Style

- All functions must be arrow functions: `export const foo = async (...) => { ... }`.
- All function parameters must use a single destructured object — no positional arguments: `markPlayerReady({ gameId })` not `markPlayerReady(gameId)`.
- Component functions are the one exception: they use destructured props in the signature directly.

## Exports

- Always use named exports (`export const`). Never use `export default`.
- Never export anything not used outside the file.

## Component Structure

- Each component lives in its own folder with a barrel `index.ts` and a co-located test:
  ```
  ComponentName/
  ├── ComponentName.tsx
  ├── ComponentName.test.tsx
  └── index.ts
  ```
- No top-level barrel file per layer (no `atoms/index.ts`). Import directly: `import { Button } from "@/components/atoms/Button"`.
- Shared atoms in `src/components/atoms/`. Page-specific components in `src/app/(pages)/[page]/_src/`.
- Page-specific sub-components can have their own `_src/` with a `components/` subfolder, recursively nested.

## Imports

- Path alias `@/*` maps to `src/`. Use it for all non-relative imports.
- Order enforced by Biome `organizeImports`: external packages → internal `@/` paths → relative paths.
- Import types separately from values using `import type`.

## Styling

- Tailwind CSS with `clsx` for conditional class composition.
- Prefer arrays of strings in `clsx` over template literals:
  ```ts
  className={clsx(
    "font-fun text-2xl",
    "px-8 py-5 rounded-2xl",
    condition && "animate-pulse",
    className,
  )}
  ```
- Use `tailwind-variants` (`tv`) for component variants. Export the variants function alongside the component.
- Custom theme tokens: `rps-blue`, `rps-red`, `rps-yellow`, font `font-fun` (Fredoka).
- Custom Tailwind animations: `animate-float`, `animate-bounce-in`, `animate-pulse-glow`, `animate-slide-in-left`.
- Styles live in the component — never create utility classes in `globals.css` for styles that belong to a component.

## HTML & Layout

- Use semantic HTML: `section`, `header`, `footer`, `nav`, `article` over generic `div`.
- Use Fragments (`<>...</>`) instead of wrapping elements when no extra DOM node is needed.
- Prefer `gap` (via `flex`/`grid`) over margin utilities (`mb-*`, `mt-*`) for sibling spacing.

## Animations

- Use **Framer Motion** (`motion.*`, `AnimatePresence`) for component transitions, entrance/exit, and interactive animations.
- Use **Tailwind CSS animations** for simple declarative effects (`animate-float`, `animate-pulse`, etc.).

## API / Service Layer

- Components never call `fetch` or axios directly — always use service functions from `src/services/`.
- Payload and response types live in the same service file as the function that uses them, declared immediately before first usage.
- All API calls wrapped with TanStack React Query `useMutation` in a `use<Action>Mutation` hook.
- Mutation hooks handle side effects (token storage, navigation, toast errors) — not the component.

## Schemas

- Zod schemas for all route request bodies and form inputs, in `src/schemas/<name>/schema.ts`.
- Each schema exports the schema and its inferred type: `createGameSchema`, `CreateGameSchemaProps`.
- Error messages are user-facing strings defined in the schema, not in the component.
- In API routes: split `request.json()` and `schema.parse()` into two separate lines.

## Providers / Context

- Wrap state transitions in named functions (verb-based), never expose raw setters through context.
- SSE state exposed via `useGameSSE()` from `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`.

## File Organization

- `src/app/(pages)/` — Next.js App Router pages, server components by default.
- `src/app/(pages)/[page]/_src/` — Client components, hooks, providers scoped to a page.
- `src/components/atoms/` — Generic reusable primitives (Button, Input, Modal, Toaster).
- `src/services/` — HTTP action helpers, one file per domain.
- `src/lib/` — Server-side MVC: `models/`, `services/`, `repositories/`, `utils/`.
- `src/schemas/` — Zod validation schemas with co-located tests.
- `src/@types/` — Shared TypeScript types (`game.types.ts`).
- `src/constants/` — Shared constants (`moves.constants.ts`, `rounds.constants.ts`).
- `src/providers/` — App-level providers (`QueryProvider.tsx`).
- `src/tests/e2e/` — Playwright e2e tests.

---

*Convention analysis: 2026-04-22*
