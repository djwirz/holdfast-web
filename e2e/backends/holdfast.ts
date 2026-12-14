// holdfast (TypeScript) at the pinned commit (scripts/fetch-holdfast.sh): two instances, a
// round-robin proxy and the shared Stripe fake, with Postgres and Redis from
// `docker compose up`.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { Backend } from './types.ts';

/** Holdfast's server package, where its entry points are run from. */
export const serverDir = resolve(import.meta.dirname, '../../vendor/holdfast/server');

/** True on the runs that use real Stripe test mode. */
export const stripe = process.env['E2E_STRIPE'] === '1' || process.env['DEMO_GIF'] === '1';

// The server's settings for the run. The fake is forced by blanking the key unless this
// is the Stripe run.
export const serverEnv = (webOrigin: string): Record<string, string> => ({
  NODE_ENV: 'development',
  APP_ORIGIN: webOrigin,
  DEV_SIGN_IN: '1',
  SESSION_SECRET: process.env['SESSION_SECRET'] ?? 'e2e-only-not-a-secret-000000000000000',
  DATABASE_URL:
    process.env['DATABASE_URL'] ?? 'postgres://holdfast:holdfast@localhost:5432/holdfast',
  REDIS_URL: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
  ...(stripe ? {} : { STRIPE_SECRET_KEY: '', STRIPE_PUBLISHABLE_KEY: '' }),
});

/** For the CLIs, which don't care which origin the servers serve. */
const cliEnv = () => ({ ...process.env, ...serverEnv('http://localhost:4173') });

export const holdfast: Backend = {
  servers: (webOrigin) => [
    {
      command: 'node src/dev/two-instances.ts',
      cwd: serverDir,
      url: 'http://localhost:3000/api/healthz',
      env: { ...serverEnv(webOrigin), PORT: '3000' },
    },
  ],

  migrate: () => {
    execFileSync(process.execPath, ['src/db/migrate-cli.ts'], {
      cwd: serverDir,
      env: cliEnv(),
      stdio: 'inherit',
    });
  },

  devLogin: (name) => `dev-${name}`,

  seed: (seconds, title) => {
    const args = ['src/seed-e2e.ts', String(seconds), ...(title ? [title] : [])];
    const out = execFileSync(process.execPath, args, {
      cwd: serverDir,
      env: cliEnv(),
      encoding: 'utf8',
    });
    return JSON.parse(out.trim().split('\n').at(-1) ?? '{}') as { id: string; title: string };
  },

  // All five invariants; any violation, or any outbox row that gave up, exits non-zero.
  check: (auctionId) => {
    const run = spawnSync(
      process.execPath,
      ['src/check-invariants.ts', '--auction', auctionId, '--wait', '60'],
      { cwd: serverDir, env: cliEnv(), encoding: 'utf8' },
    );
    return { ok: run.status === 0, holds: '0 violations', output: `${run.stdout}${run.stderr}` };
  },

  // Beside the run's two instances, sharing their fake and database.
  startInstance: (webOrigin, port) =>
    spawn(process.execPath, ['src/main.ts'], {
      cwd: serverDir,
      env: {
        ...process.env,
        ...serverEnv(webOrigin),
        PORT: String(port),
        FAKE_PAYMENTS_URL: 'http://127.0.0.1:4010',
      },
      stdio: 'ignore',
    }),

  healthPath: '/api/healthz',
};
