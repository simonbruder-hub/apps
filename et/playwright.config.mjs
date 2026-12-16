/**
 * Browser-Tests gegen den Bau mit dem erfundenen Modul (dist/test): axe, Modulwahl, Karten, Quiz, Trainer.
 *   npm run test:e2e
 * Mit vorinstalliertem Chromium: PW_CHROMIUM=/pfad/zu/chrome npm run test:e2e
 */
import { defineConfig, devices } from '@playwright/test';

const launchOptions = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {};

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4181/',
    locale: 'de-CH',
    timezoneId: 'Europe/Zurich',
    trace: 'retain-on-failure',
    // Ohne Service Worker, damit jeder Test frisch vom Server lädt; tests/e2e/offline.spec.mjs erlaubt ihn
    serviceWorkers: 'block',
    launchOptions,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 }, launchOptions } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions } },
  ],
  webServer: {
    command: 'python3 -m http.server 4181 --bind 127.0.0.1 --directory dist/test',
    url: 'http://localhost:4181/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
