import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global-setup.ts',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5186',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: [
    {
      command:
        process.platform === 'win32'
          ? '.venv\\Scripts\\python.exe backend/manage.py runserver 127.0.0.1:8765 --noreload'
          : '.venv/bin/python backend/manage.py runserver 127.0.0.1:8765 --noreload',
      url: 'http://127.0.0.1:8765/api/health/',
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
      env: { DJANGO_REQUIRE_2FA: 'false' },
    },
    { command: 'npm run dev', url: 'http://127.0.0.1:5186', reuseExistingServer: !process.env.CI },
  ],
});
