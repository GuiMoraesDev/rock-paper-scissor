# Tech Stack

**Analysis Date:** 2026-04-23

## Runtime & Language

- **TypeScript** 5.4+ — primary language; strict mode enabled (`"strict": true` in `tsconfig.json`)
- **JavaScript** — allowed via `allowJs: true` in tsconfig; config files (`next.config.js`, `tailwind.config.js`, `postcss.config.js`) use CJS
- **Node.js** 24 (`.nvmrc`) — runtime for Next.js API routes and build tooling
- **Target:** `es5` compile target with `esnext` module resolution strategy (`"moduleResolution": "bundler"`)

## Package Manager

- **npm** — lockfile `package-lock.json` present
- Dependency overrides: `import-in-the-middle` pinned to `3.0.1`

## Frameworks

- **Next.js** 15.5+ — App Router; dev server on port 3000 (`next dev --port 3000 --turbo`); production via `next build` / `next start`
- **React** 18.3+ with React DOM 18.3+

## Key Libraries

**UI & Styling:**
- `tailwindcss` 3.4+ — utility-first CSS; config at `tailwind.config.js`
- `tailwind-variants` 3.2+ — component variant system (`tv()`)
- `tailwind-merge` 3.5+ — merging conflicting Tailwind classes
- `clsx` 2.1+ — conditional class composition
- `framer-motion` 12.38+ — animations and transitions (globally mocked in tests via `vitest.setup.ts`)
- `sonner` 2.0+ — toast notifications; wrapped at `src/components/atoms/Toaster/`
- `@radix-ui/react-slot` 1.2+ — Radix UI slot primitive (used in Button atom)

**Forms & Validation:**
- `react-hook-form` 7.72+ — form state management
- `@hookform/resolvers` 5.2+ — Zod resolver for react-hook-form
- `zod` 4.3+ — schema validation for forms and API request bodies; schemas in `src/schemas/`

**Data Fetching:**
- `@tanstack/react-query` 5.97+ — server state, mutations; retry disabled by default; configured in `src/providers/QueryProvider.tsx`
- `axios` 1.15+ — HTTP client; shared instance at `src/services/api.ts` with `X-Player-Token` injection interceptor

**Real-time:**
- **SSE (Server-Sent Events)** — native browser `EventSource` / Next.js `ReadableStream`; no external library; connection managed in `src/app/(pages)/[gameId]/_src/providers/GameSSEProvider.tsx`

**Security:**
- `node:crypto` — HMAC-SHA256 token signing and `timingSafeEqual` verification in `src/server/services/playerToken.service.ts`

**Monitoring:**
- `@sentry/nextjs` 10.48+ — error tracking, performance tracing, request error capture; configured via `sentry.server.config.ts`, `sentry.edge.config.ts`

## Dev Tools

- **Biome** 2.4.9 — linting + formatting (replaces ESLint + Prettier); config at `biome.json`
  - 2-space indentation, double quotes, recommended rules, auto import organization
- **Husky** 9.1.7 — git hooks; initialized via `prepare` script
- **TypeScript** type check: `tsc --noEmit` (`npm run check-types`)

## Testing

- **Vitest** 4.1+ — unit test runner; config at `vitest.config.ts`
  - Environment: `jsdom` (via `jsdom` 29+)
  - Setup file: `vitest.setup.ts` (globally mocks framer-motion)
  - Excludes `src/tests/e2e/`
- **@testing-library/react** 16.3+ — React component testing
- **@testing-library/jest-dom** 6.9+ — custom DOM matchers (Vitest flavor)
- **Playwright** 1.58+ — E2E testing; config at `playwright.config.ts`
  - Browser: Chromium only
  - Test dir: `src/tests/e2e/`
  - Base URL: `http://localhost:3000`
  - Spins up dev server automatically unless `CI` env is set

## Build & Bundling

- **Next.js Turbopack** — dev mode (`--turbo` flag)
- **Next.js Webpack** — production builds with Sentry webpack plugin (`withSentryConfig` in `next.config.js`)
  - Source map upload enabled (`widenClientFileUpload: true`)
  - Sentry tunnel route: `/monitoring`
  - Debug logging tree-shaken in production
- **PostCSS** 8.4+ — CSS processing (`postcss.config.js`)
- **Autoprefixer** 10.4+ — vendor prefixes

## Path Aliases

- `@/*` → `src/*` (configured in both `tsconfig.json` and `vitest.config.ts`)

---

*Stack analysis: 2026-04-23*
