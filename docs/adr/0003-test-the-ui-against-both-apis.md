# 3. The UI is tested against both APIs before it merges

Date: 2026-12-14
Status: Accepted

Supersedes one consequence of [ADR 0002](0002-the-ui-is-its-own-repo-and-image.md): that the tests here run against holdfast only. The rest of ADR 0002 stands.

## Context
A merge deploys the image in front of both APIs. holdfast-ex was checked only by the smoke test, after its deploy, which signs nobody in and places no bid. A UI change that broke bidding or the live stream against it would reach its demo unnoticed.

## Options considered
1. **Leave it to holdfast-ex's own checks.** They put a pinned build of this image in front of their node, so they see a UI change only when that pin is bumped, after it has deployed.
2. **Run holdfast-ex's release image here.** It's what is deployed, but a release refuses dev sign-in, so no test could bid.
3. **Run holdfast-ex from source at a pinned commit**, with the same browser tests as holdfast.

## Decision
Option 3. CI runs the end-to-end tests twice, once per API. `E2E_API` picks the API, and `e2e/backends/` holds what differs between them: how to start it, seed an auction and check its invariants.

## Why
- **The same tests**, so a behaviour the UI relies on is asked of both.
- **The invariants are checked by each API's own checker**, against the same payment fake.

## Consequences
- CI needs Elixir and Erlang/OTP, at the versions holdfast-ex names, and takes another job's worth of minutes.
- A second pin to bump (`scripts/fetch-holdfast-ex.sh`). Until then, a change merged in holdfast-ex isn't tested here.
- The node runs from source in development mode, so what only production does (GitHub sign-in, startup checks, the release build) is still covered by holdfast-ex's checks and the smoke test.
- The APIs differ in ways the page shows and the contract doesn't fix: the name a dev sign-in gets, and the length of a bidder's alias. The tests allow for both.
