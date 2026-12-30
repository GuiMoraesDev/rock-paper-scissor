import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: "./src/tests/e2e",
  fullyParallel: false,
  retries: 1,
  timeout: 60000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    headless: true,
    contextOptions: { reducedMotion: "reduce" },
  },
  expect: { timeout: 10000 },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
  webServer: [
    {
      command: "docker compose up redis",
      port: 6379,
      reuseExistingServer: true,
    },
    {
      command: `npm run dev -- --port ${PORT}`,
      port: PORT,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
