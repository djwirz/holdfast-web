// End-to-end tests. The page is always the built UI image; the API behind it is holdfast or,
// with E2E_API=holdfast-ex, the Elixir one, each at a pinned commit (e2e/backends/).
// `pnpm test:e2e:stripe` runs the card-setup flow against real Stripe test mode with the keys
// in .env.local, and `pnpm demo:gif` records the README GIF the same way, both on holdfast.
// `pnpm test:smoke` checks an already-running deploy at SMOKE_URL and starts nothing.
import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';
import { backend } from './e2e/backend.ts';
import { stripe } from './e2e/backends/holdfast.ts';

const smokeUrl = process.env['SMOKE_URL'];
const WEB = smokeUrl ?? 'http://localhost:4173';

if (stripe && existsSync('.env.local')) process.loadEnvFile('.env.local');

export default defineConfig({
  testDir: 'e2e',
  ...(smokeUrl ? {} : { globalSetup: './e2e/global-setup.ts' }),
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: WEB, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'e2e',
      testIgnore: /(stripe|smoke|proxy|demo)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // The image's proxy, with restarts: its own API instance and UI container.
      name: 'proxy',
      testMatch: /proxy\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'smoke',
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'e2e-stripe',
      testMatch: /stripe\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // By hand: pnpm demo:gif records the README GIF (real Stripe test mode).
      name: 'demo',
      testMatch: /demo\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: smokeUrl
    ? []
    : [
        ...backend.servers(WEB).map((server) => ({
          ...server,
          reuseExistingServer: false,
          timeout: 120_000,
        })),
        {
          command:
            'docker rm -f holdfast-web-e2e >/dev/null 2>&1; exec docker run --rm ' +
            '--name holdfast-web-e2e -p 4173:8080 --add-host=host.docker.internal:host-gateway ' +
            '-e API_HOST=host.docker.internal -e API_PORT=3000 holdfast-web',
          url: `${WEB}/_ui/healthz`,
          reuseExistingServer: false,
          timeout: 60_000,
          gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
        },
      ],
});
