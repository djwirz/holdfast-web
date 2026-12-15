# holdfast-web

The browser UI for Holdfast, a real-time auction demo. It's built to be deployed on its own in front of either API, so the page and the APIs release separately.

## The Holdfast family
One problem, that a bid counts only once a card hold covers it, solved twice behind one HTTP and SSE contract and one page, and recorded from outside. No real money and only synthetic data throughout.

| Repo | What it is | See it |
|---|---|---|
| [holdfast](https://github.com/djwirz/holdfast) | The problem solved in TypeScript, Postgres and Redis: a row lock orders the bids, an outbox and a reconciler settle the holds | [live demo](https://holdfast-web-production-9f4b6a45.up.railway.app) |
| [holdfast-ex](https://github.com/djwirz/holdfast-ex) | The same contract built again in Elixir/OTP: a process per auction, an append-only event log, holds derived from state | [live demo](https://holdfast-web-production-aa99a8ad.up.railway.app) |
| [holdfast-web](https://github.com/djwirz/holdfast-web) (this repo) | The one page, deployed as its own service in front of either | both demos |
| [bid-storm](https://github.com/djwirz/bid-storm) | Records a storm of bids from outside and shows it in data; compares the two as run on one laptop, with no winner claimed | [a recorded storm](https://bid-storm.pages.dev), [the comparison](https://bid-storm.pages.dev/comparison) |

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

That builds the image and runs a bid war, accessibility checks and proxy restarts against holdfast at a pinned commit.

The same tests run against holdfast-ex at its own pinned commit ([ADR 0003](docs/adr/0003-test-the-ui-against-both-apis.md)). That also needs the Elixir and Erlang/OTP versions it names:

```bash
pnpm holdfast:fetch
```

```bash
pnpm holdfast-ex:fetch
```

```bash
docker compose -f vendor/holdfast-ex/compose.yaml up -d --wait
```

```bash
pnpm test:e2e:ex
```

To work on the page, start an API from its repo and run `pnpm dev`. `pnpm demo:gif` records the two-bidder GIF in holdfast's README, against real Stripe test mode (keys in `.env.local`).
