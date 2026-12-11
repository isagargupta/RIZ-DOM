import { defineConfig, devices } from "@playwright/test";

const sessionSecret =
  process.env.AUTH_SESSION_SECRET ?? "playwright-local-secret-value-32ch";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @rizdom/web dev",
      url: "http://127.0.0.1:3000/pl",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        AUTH_DEV_SESSIONS: "true",
        AUTH_SESSION_SECRET: sessionSecret,
        NODE_ENV: "development",
        DATABASE_URL: process.env.DATABASE_URL ?? "",
      },
    },
    {
      command: "pnpm --filter @rizdom/landlord dev",
      url: "http://127.0.0.1:3001/pl/login",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        AUTH_DEV_SESSIONS: "true",
        AUTH_SESSION_SECRET: sessionSecret,
        NODE_ENV: "development",
        DATABASE_URL: process.env.DATABASE_URL ?? "",
      },
    },
    {
      command: "pnpm --filter @rizdom/tenant dev",
      url: "http://127.0.0.1:3002/pl/login",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        AUTH_DEV_SESSIONS: "true",
        AUTH_SESSION_SECRET: sessionSecret,
        NODE_ENV: "development",
        DATABASE_URL: process.env.DATABASE_URL ?? "",
      },
    },
  ],
});
