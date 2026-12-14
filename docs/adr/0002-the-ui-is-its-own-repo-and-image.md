# 2. The UI is its own repo and image

Date: 2026-12-14
Status: Accepted

## Context
Holdfast has two APIs that serve the same HTTP/SSE contract: holdfast (TypeScript) and holdfast-ex (Elixir). The UI lived inside holdfast; holdfast-ex fetched holdfast at a pinned commit to build it. So a UI change redeployed an API, an API release rebuilt the UI, and one backend's repo owned what both serve.

## Options considered
1. **Keep the UI in holdfast, deployed as its own service.** Smallest change, but holdfast-ex still depends on the other backend's repo for its page.
2. **A shared folder or package inside holdfast** that both deploys read. The same dependency, with packaging added.
3. **Its own repo and image.** Neither API owns it. The contract types are copied, and can drift.

## Decision
Option 3. This repo holds the UI, imported from holdfast with its history. Its image is the Vite build served by Caddy, which forwards `/api/*` to whichever API `API_HOST` and `API_PORT` name. It's to be deployed once in front of each API.

## Why
- **Releases are separate.** A UI change ships without touching an API, and the other way round.
- **One origin in the browser**, so the contract, the session cookie and the origin check don't change, and there's no CORS.
- **The proxy has to earn that.** It passes the host edge's `X-Real-IP` on, so the API's per-address sign-in limit still counts visitors and not the proxy. It streams events unbuffered, and waits out a short API restart.

## Consequences
- The contract types and `formatCents` are copied from holdfast (`src/contract.ts`, `src/money.ts`). The end-to-end tests run the image against holdfast at a pinned commit, which is what catches drift; bumping the pin is a reviewed change.
- The UI must work against both APIs, and an API addition deploys before the UI that needs it.
- The tests here run against holdfast only. holdfast-ex is checked by the smoke test once deployed.
- `X-Real-IP` is trusted as given. That's right behind an edge that overwrites a caller's copy, and the image shouldn't be exposed without one.
- One more hop and one more service to run for each API.
