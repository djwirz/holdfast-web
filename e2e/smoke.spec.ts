// A deployed UI in front of either API (SMOKE_URL=https://… pnpm test:smoke). No sign-in and
// no bid, so it changes nothing: it checks what a visitor gets, through the edge, TLS and
// the proxy. It asks the API nothing that only one of the two serves.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.skip(!process.env['SMOKE_URL'], 'set SMOKE_URL to the deployed origin');

test('the UI is up, reaches its API, and offers no dev sign-in', async ({ request }) => {
  const own = await request.get('/_ui/healthz');
  expect(own.status()).toBe(200);
  const config = await request.get('/api/config');
  expect(config.status()).toBe(200);
  expect(((await config.json()) as { devSignIn: boolean }).devSignIn).toBe(false);
});

test('a visitor sees a live auction, streaming, with no serious accessibility problems', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Auctions' })).toBeVisible();
  // The pill's own state is the contract; its wording ("Open") is the component's to change.
  const live = page
    .getByRole('listitem')
    .filter({ has: page.locator('pb-state-pill[state="open"]') })
    .first();
  await expect(live).toBeVisible();
  await live.getByRole('link').click();

  // "Live" means the SSE snapshot arrived through the edge and the proxy.
  await expect(page.getByText('Live', { exact: true })).toBeVisible();
  // The host, not the price's text: an auction with no bids shows "No bids yet" inside the
  // element and has no price text to find.
  await expect(page.locator('pb-live-price')).toBeVisible();

  // A page route loaded directly (not through the app) gets the app shell too.
  await page.reload();
  await expect(page.getByText('Live', { exact: true })).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
