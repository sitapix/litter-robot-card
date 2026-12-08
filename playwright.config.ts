import { defineConfig, devices } from '@playwright/test';

/**
 * Runs the built card (`yarn build` first; `yarn e2e` does both) in real
 * browser engines: layout, container queries and the styles the unit tests'
 * simulated DOM cannot check.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
