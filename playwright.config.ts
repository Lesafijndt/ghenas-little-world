import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  timeout: 45000,
  workers: 1,
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL,
    baseURL: process.env.BASE_URL || "http://127.0.0.1:5173",
    viewport: { width: 1440, height: 900 },
    launchOptions: {
      args: [
        `--use-angle=${process.env.WEBGL_BACKEND || "swiftshader"}`,
        "--enable-gpu",
        "--enable-webgl",
        "--ignore-gpu-blocklist",
      ],
    },
    screenshot: "only-on-failure",
  },
  reporter: [["list"], ["json", { outputFile: "artifacts/e2e-results.json" }]],
});
