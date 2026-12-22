# Conventions

**Analysis Date:** 2026-04-23

## TypeScript

- Use `type` over `interface` for all type definitions.
- Import types with `import type` syntax: `import type { GameState } from "@/@types/game.types"`.
- Mixed value+type imports split the type keyword per-symbol: `import { tv, type VariantProps } from "tailwind-variants"`.
- No inline types on function signatures — declare a named `type` for params and non-primitive returns, immediately before first usage.
- Each type is declared immediately before its first usage, not grouped at the top of the file.
- Prefer `type Props = ComponentProps<"element"> & { ... }` for React component props.
- Infer Zod schema types with `z.infer<typeof schema>` and name them `<PascalCaseName>SchemaProps`.
- Never export anything not used outside the file.

Example from `src/services/lobby.api.ts`:
```ts
type CreateGamePayload = { playerName: string; rounds: number };
type CreateGameResponse = { gameId: string; playerToken: string; game: GameState };

export const createGame = async ({ playerName, rounds }: CreateGamePayload): Promise<CreateGameResponse> => {
  const { data } = await api.post<CreateGameResponse>("/api/create", { playerName, rounds });
  return data;
};
```

## Naming

- **Files:** PascalCase for components (`LobbyView.tsx`), camelCase for hooks (`useMarkPlayerReadyMutation.ts`), kebab-case suffixes for domain modules (`lobby.api.ts`, `game.service.ts`).
- **Components:** PascalCase (`LobbyView`, `ReadyButton`, `GamePlay`).
- **Hooks:** prefix `use`, verb-noun pattern — `useMarkPlayerReadyMutation`, `useCreateGameValidation`, `useLeaveGameMutation`.
- **Functions:** all names must start with a verb — `createGame`, `markPlayerReady`, `startNextRound`, `handleCopyGameCode`, `generateAIMove`, `resolveRound`.
- **Boolean-returning functions:** `has*` or `is*` prefix — `hasGame`, `hasConnection`.
- **Types:** PascalCase — `GameState`, `RoundResult`, `PlayerMeta`.
- **Context named functions:** verb-based, communicate intent — `markRematchSent`, `markRematchCancelled`, `setGameNotFound`. Never expose raw setState through context.

## Function Style

- All functions must be arrow functions: `export const foo = async (...) => { ... }`.
- Exception: React component functions may use `export function ComponentName(...)` syntax (as seen in `src/components/atoms/Button/Button.tsx`), but arrow functions are preferred for all non-component code.
- All function parameters must use a single destructured object — no positional arguments:
  - Correct: `export const kickPlayer = async ({ gameId }: GameIdPayload): Promise<void> => { ... }`
  - Forbidden: `export const kickPlayer = async (gameId: string): Promise<void> => { ... }`

## Exports

- Always use named exports (`export const`). Never use `export default`.
- Never export anything not used outside the file.

## Component Structure

Each component lives in its own folder with a barrel `index.ts` and a co-located test:
```
ComponentName/
├── ComponentName.tsx
├── ComponentName.test.tsx
└── index.ts
```

- No top-level barrel file per layer (no `atoms/index.ts`). Import directly: `import { Button } from "@/components/atoms/Button"`.
- Shared atoms in `src/components/atoms/`. Page-specific components in `src/app/(pages)/[page]/_src/`.
- Page-specific sub-components can have their own `_src/` with a `components/` subfolder, recursively nested.
- Interactive elements must have `data-testid` attributes for stable e2e targeting.

## asChild Pattern

Use `@radix-ui/react-slot` `Slot` when a component needs to render as a different element instead of union-type approaches (`as="link"`):

```tsx
// In component
const Comp = asChild ? Slot : "button";
return <Comp {...props} />;

// In usage
<Button asChild variant="ghost" size="sm">
  <Link href="/">Back</Link>
</Button>
```

## Imports

- Path alias `@/*` maps to `src/`. Use it for all non-relative imports.
- Import order enforced by Biome `organizeImports`: external packages → internal `@/` paths → relative paths.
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
- Use `tailwind-variants` (`tv`) for component variants. Export the variants function alongside the component so styles can be reused independently.
- Custom theme tokens: `rps-blue`, `rps-red`, `rps-yellow`, font `font-fun` (Fredoka).
- Custom Tailwind animations: `animate-float`, `animate-bounce-in`, `animate-pulse-glow`, `animate-slide-in-left`.
- Styles live in the component — never create utility classes in `globals.css` for styles that belong to a component.

Example from `src/components/atoms/Button/Button.tsx`:
```ts
export const buttonVariants = tv({
  base: ["inline-flex items-center", "font-fun cursor-pointer"],
  variants: {
    variant: {
      blue: "bg-rps-blue border-rps-blue-dark text-white",
      ghost: "bg-transparent text-gray-400",
    },
    size: { md: ["text-2xl md:text-3xl", "px-8 py-5 rounded-2xl"], sm: ["text-xl", "px-4 py-2 rounded-xl"] },
    glow: { true: "animate-pulse-glow" },
  },
  defaultVariants: { variant: "blue", size: "md", glow: false },
});
```

## HTML & Layout

- Use semantic HTML: `section`, `header`, `footer`, `nav`, `article` over generic `div`.
- Use Fragments (`<>...</>`) instead of wrapping elements when no extra DOM node is needed.
- Prefer `gap` (via `flex`/`grid`) over margin utilities (`mb-*`, `mt-*`) for sibling spacing.

## Animations

- Use **Framer Motion** (`motion.*`, `AnimatePresence`) for component transitions, entrance/exit, and interactive animations (hover, tap).
- Use **Tailwind CSS animations** for simple declarative effects (`animate-float`, `animate-pulse`, etc.).

## API / Service Layer

- Components never call `fetch` or axios directly — always use service functions from `src/services/`.
- Shared axios instance in `src/services/api.ts`. Request interceptor injects `X-Player-Token` from sessionStorage. Response interceptor normalizes errors.
- One file per domain: `lobby.api.ts`, `game.api.ts`, `results.api.ts`.
- Payload and response types live in the same service file, declared immediately before first usage.
- All API calls wrapped with TanStack React Query `useMutation` in a `use<Action>Mutation` hook.
- Mutation hooks handle side effects (token storage, navigation, toast errors) — not the component.

## Schemas

- Zod schemas for all route request bodies and form inputs, in `src/schemas/<name>/schema.ts`.
- Each file exports the schema and its inferred type: e.g. `createGameSchema` and `CreateGameSchemaProps`.
- Error messages are user-facing strings defined in the schema, not in the component.
- In API routes: split `request.json()` and `schema.parse()` into two separate lines.

## Providers / Context

- Wrap state transitions in named functions (verb-based), never expose raw setters through context.
- SSE state exposed via `useGameSSE()` from `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`.
- `setGameNotFound` is NOT part of `useGameSSE()` — it comes from `useGameNotFound()` and is called internally by `GameSSEProvider`.

## Server-side Architecture

Strict layer order — routes → repositories → services → models. Never skip a layer. Routes must not import models directly.

- **Models** (`src/server/models/`) — In-memory `Map` singletons. Only services import them.
- **Services** (`src/server/services/`) — Each service owns exactly one model. No HTTP concerns.
- **Repositories** (`src/server/repositories/`) — One file per route domain, one exported function per API action.
- **Utils** (`src/server/utils/`) — Pure functions with no model/service imports.

## Pages

- `page.tsx` files are server components by default (no `"use client"`). All interactivity delegated to `_src/` client components.
- Pages live under `src/app/(pages)/` route group (no URL segment impact).
- Each game phase page (`lobby`, `game`, `results`) delegates entirely to a `*View` component in `_src/views/`.

## File Organization

- `src/app/(pages)/` — Next.js App Router pages, server components by default.
- `src/app/(pages)/[page]/_src/` — Client components, hooks, providers scoped to a page.
- `src/components/atoms/` — Generic reusable primitives (Button, Input, Modal, Toaster).
- `src/services/` — HTTP action helpers, one file per domain.
- `src/server/` — Server-side MVC: `models/`, `services/`, `repositories/`, `utils/`.
- `src/schemas/` — Zod validation schemas with co-located tests.
- `src/@types/` — Shared TypeScript types (`game.types.ts`).
- `src/constants/` — Shared constants (`moves.constants.ts`, `rounds.constants.ts`). Use `MOVES_OPTIONS` from `src/constants/moves.constants.ts` — never redefine move lists.
- `src/providers/` — App-level providers (`QueryProvider.tsx`).
- `src/tests/e2e/` — Playwright e2e tests.

## Formatting & Linting

**Formatter/Linter:** Biome 2.4.9 (`biome.json`)
- Indent: spaces, width 2.
- Quote style: double quotes.
- Import organization: automatic via Biome assist (`organizeImports: "on"`).
- Recommended rules enabled + CSS linting. `suspicious.noUnknownAtRules` disabled.
- Git hooks via Husky (`husky` v9).

```bash
npm run lint        # biome check .
npm run lint:fix    # biome check --write .
npm run check-types # tsc --noEmit
```

---

*Convention analysis: 2026-04-23*
