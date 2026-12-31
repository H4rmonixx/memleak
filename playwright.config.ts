import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env["E2E_BASE_URL"];
if (!baseURL) {
  // The tests write to the database, so they only run on the temporary one.
  throw new Error("Run the browser tests with: npm run test:e2e");
}

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  reporter: "list",
  use: {
    actionTimeout: 10_000,
    ...devices["Desktop Chrome"],
    baseURL,
    contextOptions: { reducedMotion: "reduce" },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
