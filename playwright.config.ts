// End-to-end tests. The page is always the built UI image; the API is holdfast at a pinned
// commit (scripts/fetch-holdfast.sh): two instances, a round-robin proxy and the shared
// Stripe fake, with Postgres and Redis from `docker compose up`. `pnpm test:e2e:stripe`
// runs the card-setup flow against real Stripe test mode with the keys in .env.local, and
// `pnpm demo:gif` records the README GIF the same way.
// `pnpm test:smoke` checks an already-running deploy at SMOKE_URL and starts nothing.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const stripe = process.env['E2E_STRIPE'] === '1' || process.env['DEMO_GIF'] === '1';
const smokeUrl = process.env['SMOKE_URL'];
const WEB = smokeUrl ?? 'http://localhost:4173';

/** Holdfast's server package, where its entry points are run from. */
const serverDir = resolve(import.meta.dirname, 'vendor/holdfast/server');

if (stripe && existsSync('.env.local')) process.loadEnvFile('.env.local');

// The server's settings for the run. The fake is forced by blanking the key unless this
// is the Stripe run.
const serverEnv: Record<string, string> = {
  NODE_ENV: 'development',
  APP_ORIGIN: WEB,
  DEV_SIGN_IN: '1',
  SESSION_SECRET: process.env['SESSION_SECRET'] ?? 'e2e-only-not-a-secret-000000000000000',
  DATABASE_URL:
    process.env['DATABASE_URL'] ?? 'postgres://holdfast:holdfast@localhost:5432/holdfast',
  REDIS_URL: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
  ...(stripe ? {} : { STRIPE_SECRET_KEY: '', STRIPE_PUBLISHABLE_KEY: '' }),
};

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
        {
          command: 'node src/dev/two-instances.ts',
          cwd: serverDir,
          url: 'http://localhost:3000/api/healthz',
          env: { ...serverEnv, PORT: '3000' },
          reuseExistingServer: false,
          timeout: 60_000,
        },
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

export { serverDir, serverEnv };
