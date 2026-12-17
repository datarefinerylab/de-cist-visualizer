import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

// Unit and component tests. The end-to-end tests are run by Playwright, see `playwright.config.ts`.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url))
      },
      // Outside of an SSR app, Quasar must be loaded as the client build.
      { find: /^quasar$/, replacement: "quasar/dist/quasar.client.js" }
    ]
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.ts"]
  }
});
