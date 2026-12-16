import { defineConfig } from '@playwright/test';

const port = 18330;
const baseURL = `http://127.0.0.1:${port}`;
const demoPort = port + 1;

export default defineConfig({
  testMatch: 'home-assistant.ts',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  outputDir: 'results/home-assistant',
  use: { actionTimeout: 10_000, baseURL, locale: 'en-US' },
  webServer: [
    {
      cwd: process.cwd(),
      command: `pnpm demo && pnpm exec vite preview --outDir site/demo --host 127.0.0.1 --port ${demoPort} --strictPort`,
      url: `http://127.0.0.1:${demoPort}`,
      reuseExistingServer: false,
    },
    {
      cwd: process.cwd(),
      command: `uv run scripts/home-assistant.py ${port}`,
      url: `${baseURL}/api/onboarding`,
      timeout: 240_000,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    },
  ],
});
