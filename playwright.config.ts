import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/results',
  workers: 2,
  forbidOnly: !!process.env['CI'],
  reporter: 'dot',
  use: {
    screenshot: 'only-on-failure',
  },
});
