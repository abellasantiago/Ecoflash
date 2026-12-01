import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  // Un navegador por vez, para no sobrecargar equipos con poca memoria.
  workers: 1,
  timeout: 120_000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', locale: 'es-UY' },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
  projects: ['chromium', 'firefox', 'webkit'].map((name) => ({ name, use: { browserName: name } })),
});
