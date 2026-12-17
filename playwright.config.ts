import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against the production build. The backend and the map tiles are mocked by request routing in the
// tests, so no backend is needed. The port is the app's own, so it does not clash with a dev server or the backend.
const PORT = 9111;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? [["list"], ["html"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure"
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1400, height: 900 },
        // The map needs WebGL, which headless Chromium only has through the software renderer.
        launchOptions: {
          args: [
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--ignore-gpu-blocklist"
          ]
        }
      }
    }
  ],
  webServer: {
    command: `yarn build && node e2e/serve-dist.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env["CI"],
    timeout: 300_000
  }
});
