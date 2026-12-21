# holdfast-web: instructions for Claude

The browser UI for Holdfast, a real-time auction demo where a bid counts only once a Stripe test-mode authorization hold covers it. One image, deployed in front of either API: [holdfast](https://github.com/djwirz/holdfast) (TypeScript) or [holdfast-ex](https://github.com/djwirz/holdfast-ex) (Elixir). Use they/them for Dan.

## Status
The page, its image and its tests are here (ADR 0002). The demo GIF recording is here too. The live demos of both holdfast and holdfast-ex are served by this image.

## Commands
- Node 26 (`.nvmrc`), pnpm via corepack.
- `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- `pnpm dev`: the page on :5173 (Vite), forwarding `/api` to `HOLDFAST_API` (default `http://localhost:3000`). Start an API from its own repo, with `APP_ORIGIN=http://localhost:5173`.
- `pnpm image`: builds `Dockerfile.web`. It needs `API_HOST` to run; `API_PORT` and `PORT` default to 8080; `/_ui/healthz` is its own health.
- `pnpm test:e2e`: builds the image and runs Playwright against it. Needs `docker compose up -d --wait`, `pnpm holdfast:fetch` (holdfast at the commit pinned in `scripts/fetch-holdfast.sh`) and `pnpm exec playwright install chromium` once.
- `pnpm test:e2e:ex`: the same tests against holdfast-ex (ADR 0003). Needs `pnpm holdfast:fetch` (for the Stripe fake), `pnpm holdfast-ex:fetch` (holdfast-ex at the commit pinned in `scripts/fetch-holdfast-ex.sh`, compiled with the Elixir and OTP it names) and `docker compose -f vendor/holdfast-ex/compose.yaml up -d --wait`. What differs between the APIs is in `e2e/backends/`.
- `pnpm test:e2e:stripe`: the real-card flow, by hand, with the test keys in `.env.local`.
- `pnpm demo:gif`: records `docs/demo.gif` (two bidders, two API instances, real Stripe test mode; checks Stripe's record of the holds), ffmpeg in Docker. Same needs as `pnpm test:e2e:stripe`. holdfast's README shows the GIF, so copy it there when re-recording.
- `pnpm test:smoke` with `SMOKE_URL=https://…`: checks a deployed UI in front of either API. Signs nobody in, places no bid. `smoke.yml` runs it against each demo after its deploy.
- Layout: `src` (Vite + React; the live view is a pure reducer in `src/live.ts`), `e2e` (Playwright), `Caddyfile` (the proxy). `vendor/` is ignored. Use `.ts` import paths and only erasable syntax.
- Our own packages (`@djwirzz/*`) are exempt from pnpm's release-age hold, in `pnpm-workspace.yaml` (ADR 0005); `Dockerfile.web` copies that file. Everything else keeps the hold.
- Prettier skips Markdown on purpose: never reformat docs or merged ADRs.

## The contract
- The HTTP/SSE contract is holdfast's `docs/spec.md` §6. This repo doesn't change it.
- The UI must work against both APIs. An API addition deploys before the UI that needs it.
- `src/contract.ts` and `src/money.ts` are copies from holdfast's `shared/`. Change them only to follow holdfast, and say from which commit.
- The invariants (holdfast's spec §7) belong to the APIs. The bid-war test checks them behind the page; never weaken that check to make a test pass.

## How we work
- Pull requests only; never push to `main`. Merged PRs are the project's record.
- One thin end-to-end slice per PR. Start each slice in plan mode.
- **Problem first.** Every tool, feature and dependency must earn its place through the problem. Each slice's plan says why for anything new. Never add something to show a skill.
- Every decision that would be expensive to reverse gets an ADR in `docs/adr/` (format: ADR 0001). Don't decide silently in code.
- ADRs are written as `Accepted` in the PR that adds them. Never rewrite a merged ADR's decision: add a new ADR that supersedes it.

## Constraints
- Never employer code, data or names beyond what's public. Stripe **test mode** only; synthetic data only.
- Secrets never in the repo, logs or PR text. Nothing secret belongs in the UI or its image.
- Numbers in docs: honest estimates in words, never false precision.

## Local differences
- Developing against a deployed API: sign-in and bidding from localhost likely won't work, because the API refuses writes from another `Origin` and the Vite proxy keeps the page's (`changeOrigin: false`). Read from the code, not tried. Don't weaken the API's origin check without asking.
