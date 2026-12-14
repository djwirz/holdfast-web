import { type Browser, type Page, expect } from '@playwright/test';
import { backend } from './backend.ts';

/** A fresh open auction ending in `seconds`, made by the API's own code. */
export function seedAuction(seconds: number, title?: string): { id: string; title: string } {
  return backend.seed(seconds, title);
}

/** A bidder in their own browser context, signed in through the dev form on the page. */
export async function bidder(browser: Browser, name: string, path: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(path);
  await page.getByLabel('Dev sign-in name').fill(name);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText(`Signed in as ${backend.devLogin(name)}`)).toBeVisible();
  return page;
}

export async function bid(page: Page, dollars: string): Promise<void> {
  const input = page.getByLabel(/Your bid in dollars/);
  await input.fill(dollars);
  await page.getByRole('button', { name: 'Bid', exact: true }).click();
}

/**
 * The API's invariant checker against the running stack: waits until the auction has settled,
 * then checks the invariants with the shared fake's record.
 */
export function checkInvariants(auctionId: string) {
  return backend.check(auctionId);
}

/** Saves a test card through Stripe's card form on the page (real test mode only). */
export async function addCard(page: Page, number: string) {
  await page.getByRole('button', { name: 'Add a card' }).click();
  // Stripe's card-only element: one iframe with all four fields.
  const card = page.locator('iframe[title*="card payment input"]').first().contentFrame();
  await card.getByPlaceholder('Card number').fill(number);
  await card.getByPlaceholder('MM / YY').fill('12 / 34');
  await card.getByPlaceholder('CVC').fill('123');
  const zip = card.getByPlaceholder('ZIP');
  if (await zip.isVisible().catch(() => false)) await zip.fill('94107');
  await page.getByRole('button', { name: 'Save card' }).click();
  await expect(page.getByRole('heading', { name: 'Place a bid' })).toBeVisible({
    timeout: 30_000,
  });
}
