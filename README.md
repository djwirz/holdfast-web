# holdfast-web

The browser UI for [Holdfast](https://github.com/djwirz/holdfast), a real-time auction demo where a bid counts only once a card hold covers it (Stripe test mode, synthetic data). It's built to be deployed on its own in front of either API, [holdfast](https://github.com/djwirz/holdfast) (TypeScript) or [holdfast-ex](https://github.com/djwirz/holdfast-ex) (Elixir), so the page and the APIs release separately. It serves holdfast's live demo; holdfast-ex still serves its own copy of the page.

## How it fits
The image is the built page served by Caddy, which forwards `/api/*` to the API. The browser sees one origin, so there's no CORS. Why it's split this way: [ADR 0002](docs/adr/0002-the-ui-is-its-own-repo-and-image.md).

## Run it
Node 26 and pnpm (via corepack), and Docker.

```bash
pnpm install
docker compose up -d --wait
pnpm holdfast:fetch
pnpm exec playwright install chromium
pnpm test:e2e
```

That builds the image and runs a bid war, accessibility checks and proxy restarts against holdfast at a pinned commit. To work on the page, start an API from its repo and run `pnpm dev`. `pnpm demo:gif` records the two-bidder GIF in holdfast's README, against real Stripe test mode (keys in `.env.local`).
