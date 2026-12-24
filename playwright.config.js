import { defineConfig } from "@playwright/test";

// Tests run against the Vite dev server, which talks to the local Firebase
// emulator (never live data). Start the emulator first: npm run emulator
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  workers: 1, // tests share one emulator database, so run them one at a time
  reporter: [["list"]],
  // Visual check screenshots hold personal data: kept OUTSIDE the repo, never committed.
  snapshotPathTemplate: "../lc-visual-snapshots/{arg}{ext}",
  globalSetup: "./tests/global-setup.js",
  use: { baseURL: "http://127.0.0.1:5173/Life-Care/", viewport: { width: 412, height: 915 } },
  projects: [
    { name: "app", testIgnore: /env-build\.spec|visual-freeze\.spec/ },
    // PART 0 (23 Nov): the visual freeze vs beta v2.20.2 — synthetic data only, so its baselines live in the repo.
    { name: "visual", testMatch: /visual-freeze\.spec/, snapshotPathTemplate: "tests/visual-baseline/{arg}{ext}" },
    // A dev server built as the "build" environment, to test the badge, title, version and noindex.
    { name: "env-build", testMatch: /env-build\.spec/, use: { baseURL: "http://127.0.0.1:5175/Life-Care/build/" } },
  ],
  webServer: [
    { command: "VITE_LOCKED_UIDS=test-locked-uid npx vite", url: "http://127.0.0.1:5173/Life-Care/", reuseExistingServer: true, timeout: 60000 },
    {
      command: "VITE_LOCKED_UIDS=test-locked-uid npx vite --port 5175 --base /Life-Care/build/",
      url: "http://127.0.0.1:5175/Life-Care/build/",
      reuseExistingServer: true,
      timeout: 60000,
      env: { VITE_APP_ENV: "build", VITE_BUILD_SHA: "test123", VITE_DATA_ROOT: "data_build" },
    },
  ],
});
