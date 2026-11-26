import { defineConfig, devices } from '@playwright/test';
import { API_URL, APP_URL, BACKEND_PORT, FRONTEND_PORT, STUB_PORT, STUB_URL, DATABASE_URL } from './utils/env';

// Tests share one isolated e2e database and one AI stub, so they run serially.
const RATE_LIMITED_PORT = BACKEND_PORT + 1;
const baseEnv = {
  DATABASE_URL: DATABASE_URL ?? '',
  BACKEND_PORT: String(BACKEND_PORT),
  FRONTEND_PORT: String(FRONTEND_PORT),
  STUB_PORT: String(STUB_PORT),
};

export default defineConfig({
  testDir: './tests',
  outputDir: 'reports/artifacts',
  globalSetup: './utils/globalSetup.ts',
  globalTeardown: './utils/globalTeardown.ts',
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['html', { outputFolder: 'reports/html', open: 'never' }], ['json', { outputFile: 'reports/results.json' }]],
  use: {
    baseURL: APP_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    { name: 'api', testMatch: /tests\/(api|security)\/.*\.api\.spec\.ts/, use: { baseURL: API_URL } },
    {
      name: 'desktop',
      testMatch: /tests\/(user|admin|security)\/.*\.spec\.ts/,
      testIgnore: /\.api\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'tablet', testMatch: /responsive\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'mobile', testMatch: /responsive\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: [
    { command: 'tsx utils/stubServer.ts', url: `${STUB_URL}/__health`, env: baseEnv, reuseExistingServer: false, timeout: 30_000 },
    { command: `sh utils/startBackend.sh ${BACKEND_PORT} 100000`, url: `${API_URL}/health`, env: baseEnv, reuseExistingServer: false, timeout: 60_000 },
    { command: `sh utils/startBackend.sh ${RATE_LIMITED_PORT} 5`, url: `http://localhost:${RATE_LIMITED_PORT}/health`, env: baseEnv, reuseExistingServer: false, timeout: 60_000 },
    {
      command: `npx vite --port ${FRONTEND_PORT} --strictPort`,
      cwd: '../frontend',
      url: APP_URL,
      env: { VITE_API_URL: API_URL },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
