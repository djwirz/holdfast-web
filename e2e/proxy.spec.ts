// The page served on its own (ADR 0002): what the UI image's proxy must keep true that one
// origin used to give for free. It runs its own API instance and its own UI container, so it
// can restart either mid-auction. `pnpm test:e2e` builds the image first.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { serverDir, serverEnv } from '../playwright.config.ts';
import { bid, bidder, seedAuction } from './support.ts';

const API_PORT = 3100;
const UI = 'http://localhost:4174';
const CONTAINER = 'holdfast-web-proxy-test';

let api: ChildProcess | null = null;

async function until(url: string): Promise<void> {
  await expect
    .poll(
      () =>
        fetch(url).then(
          (r) => r.status,
          () => 0,
        ),
      { timeout: 30_000 },
    )
    .toBe(200);
}

/** One server instance beside the two the run already has, sharing their fake and database. */
async function startApi(): Promise<void> {
  api = spawn(process.execPath, ['src/main.ts'], {
    cwd: serverDir,
    env: {
      ...process.env,
      ...serverEnv,
      APP_ORIGIN: UI,
      PORT: String(API_PORT),
      FAKE_PAYMENTS_URL: 'http://127.0.0.1:4010',
    },
    stdio: 'ignore',
  });
  await until(`http://localhost:${String(API_PORT)}/api/healthz`);
}

async function stopApi(): Promise<void> {
  const running = api;
  api = null;
  if (!running || running.exitCode !== null) return;
  const exited = new Promise((done) => running.once('exit', done));
  running.kill('SIGTERM');
  await exited;
}

const docker = (...args: string[]) => execFileSync('docker', args, { stdio: 'pipe' });

test.beforeAll(async () => {
  try {
    docker('rm', '-f', CONTAINER);
  } catch {
    // Nothing left over from an earlier run.
  }
  await startApi();
  docker(
    ...['run', '-d', '--name', CONTAINER, '-p', '4174:8080'],
    '--add-host=host.docker.internal:host-gateway',
    ...['-e', 'API_HOST=host.docker.internal', '-e', `API_PORT=${String(API_PORT)}`],
    'holdfast-web',
  );
  await until(`${UI}/_ui/healthz`);
});

test.afterAll(async () => {
  docker('rm', '-f', CONTAINER);
  await stopApi();
});

test('files are cached like holdfast cached them', async ({ request }) => {
  const html = { accept: 'text/html' };
  for (const path of ['/', '/auctions/00000000-0000-4000-8000-000000000000']) {
    const page = await request.get(`${UI}${path}`, { headers: html });
    expect(page.status(), path).toBe(200);
    expect(await page.text()).toContain('<title>Holdfast</title>');
    expect(page.headers()['cache-control']).toBe('no-cache');
  }
  const src = /src="(\/assets\/[^"]+)"/.exec(await (await request.get(UI)).text())?.[1];
  const asset = await request.get(`${UI}${src ?? '/assets/none'}`);
  expect(asset.status()).toBe(200);
  expect(asset.headers()['cache-control']).toBe('public, max-age=31536000, immutable');

  const missing = await request.get(`${UI}/assets/missing.js`);
  expect(missing.status()).toBe(404);
  expect(missing.headers()['cache-control']).not.toContain('immutable');

  const unknown = await request.get(`${UI}/api/nope`, { headers: html });
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toEqual({ error: 'not_found', message: 'not found' });
});

// The API limits sign-ins per address (holdfast's spec §9). Through the proxy every visitor
// would share the proxy's address, unless it passes on the one the host's edge names.
test('each visitor gets their own sign-in rate limit', async ({ request }) => {
  // Fresh addresses each run: the counters live in Redis for a minute.
  const run = Math.floor(Math.random() * 250);
  const signIn = async (visitor: string) => {
    const res = await request.post(`${UI}/api/auth/dev`, {
      headers: { origin: UI, 'x-real-ip': visitor },
      data: { login: 'limited' },
    });
    return res.status();
  };
  const first = `198.18.${String(run)}.1`;
  const statuses: number[] = [];
  for (let i = 0; i < 25 && !statuses.includes(429); i++) statuses.push(await signIn(first));
  expect(statuses.at(-1)).toBe(429);
  expect(await signIn(`198.18.${String(run)}.2`)).toBeLessThan(300);
});

/** Reads an event stream until it holds `marker`. */
async function readStream(url: string, headers: Record<string, string>, marker: string) {
  const abort = new AbortController();
  const timer = setTimeout(() => {
    abort.abort();
  }, 10_000);
  try {
    const res = await fetch(url, { headers, signal: abort.signal });
    let text = '';
    for await (const chunk of res.body ?? []) {
      text += new TextDecoder().decode(chunk);
      if (text.includes(marker)) return text;
    }
    return text;
  } finally {
    clearTimeout(timer);
    abort.abort();
  }
}

test('a resume with Last-Event-ID gets the missed events through the proxy', async ({
  browser,
}) => {
  const auction = seedAuction(60);
  const events = `${UI}/api/auctions/${auction.id}/events`;
  const first = await readStream(events, {}, 'event: snapshot');
  const version = /\nid: (\d+)/.exec(first)?.[1] ?? '';
  const alice = await bidder(browser, 'resume', `${UI}/auctions/${auction.id}`);
  await bid(alice, '10.00');
  await expect(alice.getByTestId('bid-status')).toHaveText('Your bid is the high bid.');

  const resumed = await readStream(events, { 'last-event-id': version }, 'event: bid.accepted');
  expect(resumed).toContain('event: bid.accepted');
  expect(resumed).not.toContain('event: snapshot');
});

test('an auction that does not exist says so, rather than retrying', async ({ page }) => {
  await page.goto(`${UI}/auctions/00000000-0000-4000-8000-000000000000`);
  await expect(page.getByRole('heading', { name: 'Auction not found' })).toBeVisible();
});

test('the page recovers when the UI or its API restarts mid-auction', async ({ browser }) => {
  const auction = seedAuction(150);
  const path = `/auctions/${auction.id}`;
  const watcher = await bidder(browser, 'watcher', `${UI}${path}`);
  // Bids come in through the run's other page and instances, so they happen during outages.
  const other = await bidder(browser, 'other', path);
  const price = watcher.getByTestId('current-price');
  const live = watcher.getByText('Live', { exact: true });
  await expect(live).toBeVisible();

  docker('restart', CONTAINER);
  await bid(other, '10.00');
  await expect(price).toHaveText('$10.00', { timeout: 20_000 });
  await expect(live).toBeVisible();

  // Longer than the proxy waits, so the browser is answered 502 and EventSource gives up.
  await stopApi();
  await bid(other, '12.00');
  await watcher.waitForTimeout(15_000);
  await startApi();
  await expect(price).toHaveText('$12.00', { timeout: 30_000 });
  await expect(live).toBeVisible();
});

test('a page opened while its API is down loads once it is back', async ({ page }) => {
  await stopApi();
  await page.goto(UI);
  // Longer than the proxy waits, so the first load has failed.
  await expect(page.getByRole('alert')).toContainText('isn’t answering', { timeout: 30_000 });
  await startApi();
  await expect(page.getByRole('heading', { name: 'Auctions' })).toBeVisible({ timeout: 30_000 });
});

test('the auction list loads on a later try if the first one fails', async ({ page }) => {
  let failed = false;
  await page.route('**/api/auctions', async (route) => {
    if (failed) return route.continue();
    failed = true;
    return route.fulfill({ status: 502 });
  });
  const auction = seedAuction(60);
  await page.goto(UI);
  await expect(page.getByRole('link', { name: auction.title })).toBeVisible();
});
