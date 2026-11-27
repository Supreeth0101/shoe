import { defineConfig } from "@playwright/test";
const origin = "http://localhost:3100";
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 75_000,
  use: {
    baseURL: origin,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: {
    command: process.env.PLAYWRIGHT_USE_BUILD === "1" ? "npm run start -- --hostname localhost --port 3100" : "npm run dev -- --port 3100",
    url: origin + "/api/health",
    timeout: 120_000,
    env: { DEPLOY_ENV: "ci", OTP_MODE: "fake", APP_ORIGIN: origin, LOCAL_DB_DIR: ".local/playwright-" + Date.now() },
  },
});
