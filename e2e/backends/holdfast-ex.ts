// holdfast-ex (Elixir) at the pinned commit (scripts/fetch-holdfast-ex.sh): one node, as it
// is deployed, run from source because a release refuses dev sign-in. It uses its own
// Postgres (vendor/holdfast-ex/compose.yaml) and holdfast's shared Stripe fake.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { Backend } from './types.ts';

const root = resolve(import.meta.dirname, '../..');
const exDir = resolve(root, 'vendor/holdfast-ex');
const FAKE = 'http://127.0.0.1:4010';

// The run's node and the one the proxy tests add form a cluster, so bids through one still
// reach the other's streams. Distribution stays on this machine.
const NODE = 'hfweb1@127.0.0.1';
const EXTRA = 'hfweb2@127.0.0.1';

const nodeEnv = (webOrigin: string, port: number): Record<string, string> => ({
  MIX_ENV: 'dev',
  PORT: String(port),
  APP_ORIGIN: webOrigin,
  FAKE_PAYMENTS_URL: FAKE,
  STRIPE_SECRET_KEY: '',
  CLUSTER_NODES: `${NODE},${EXTRA}`,
  CLIENT_IP_HEADER: 'x-real-ip',
  ERL_EPMD_ADDRESS: '127.0.0.1',
});

// Outside production the node listens on loopback only, which the UI's container can't
// reach on Linux. So the address is set before the application starts.
const START =
  'Application.put_env(:holdfast_ex, :http_ip, {0, 0, 0, 0}); ' +
  '{:ok, _} = Application.ensure_all_started(:holdfast_ex)';

const nodeArgs = (name: string) => [
  ...['--name', name, '--cookie', 'holdfast-web-e2e'],
  ...['--erl', '-kernel inet_dist_use_interface {127,0,0,1}'],
  ...['-S', 'mix', 'run', '--no-start', '--no-halt', '-e', START],
];

const quoted = (args: string[]) => args.map((a) => `'${a}'`).join(' ');

const mix = (...args: string[]) =>
  execFileSync('mix', args, {
    cwd: exDir,
    env: { ...process.env, MIX_ENV: 'dev' },
    encoding: 'utf8',
  });

let seeded = 0;

export const holdfastEx: Backend = {
  servers: (webOrigin) => [
    {
      command: 'node src/payments/fake-server.ts',
      cwd: resolve(root, 'vendor/holdfast/server'),
      url: `${FAKE}/healthz`,
      env: { FAKE_PORT: '4010' },
    },
    {
      // Migrated first: the node reads the database as soon as it starts.
      command:
        'mix do ecto.create --quiet + ecto.migrate --quiet && ' +
        `exec elixir ${quoted(nodeArgs(NODE))}`,
      cwd: exDir,
      url: 'http://localhost:3000/healthz',
      env: nodeEnv(webOrigin, 3000),
    },
  ],

  migrate: () => {
    // The node's command already did.
  },

  devLogin: (name) => name,

  seed: (seconds, title) => {
    // Unique, so a test can find its own auction in the list.
    const name = title ?? `E2E lamp ${String(Date.now())}-${String(seeded++)}`;
    const out = mix('holdfast.seed', '--ends-in', String(seconds), '--title', name);
    return { id: out.trim().split('\n').at(-1) ?? '', title: name };
  },

  // With the fake's record, so all of invariants 1 to 5 and the winner's capture.
  check: (auctionId) => {
    const run = spawnSync('mix', ['holdfast.check', auctionId, '--wait', '60', '--fake', FAKE], {
      cwd: exDir,
      env: { ...process.env, MIX_ENV: 'dev' },
      encoding: 'utf8',
    });
    return {
      ok: run.status === 0,
      holds: 'invariants 1 to 5 hold',
      output: `${run.stdout}${run.stderr}`,
    };
  },

  startInstance: (webOrigin, port) =>
    spawn('elixir', nodeArgs(EXTRA), {
      cwd: exDir,
      env: { ...process.env, ...nodeEnv(webOrigin, port) },
      stdio: 'ignore',
    }),

  healthPath: '/healthz',
};
