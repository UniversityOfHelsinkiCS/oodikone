import { defineConfig, devices } from '@playwright/test'

const galleryUrl = 'http://localhost:3100/playwright/gallery/index.html'

/**
 * See https://playwright.dev/docs/test-components.
 */
export default defineConfig({
  testDir: './tests',
  /* The base directory, relative to the config file, for snapshot files created with toMatchSnapshot and toHaveScreenshot. */
  snapshotDir: './tests/__snapshots__',
  /* Maximum time one test can run for. */
  timeout: 10_000,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Enable parallel jobs in CI also */
  workers: process.env.CI ? 2 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [['list'], ['blob']] : [['list', { printSteps: true }]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    testIdAttribute: 'data-cy',

    /* `mount` navigates to the story gallery, served as a prebuilt bundle by `vite preview` */
    baseURL: galleryUrl,
    serviceWorkers: 'block',
    reuseContext: true,
  },

  // Don't run unit tests with playwright
  testIgnore: '*.test.ts',

  webServer: {
    command: 'vite build && vite preview --port 3100 --strictPort',
    url: galleryUrl,
    reuseExistingServer: !process.env.CI,
    env: { REACT_RUNNING_TESTS: 'true' },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
})
