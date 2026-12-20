# 5. The page's parts come from a published components package

Date: 2026-12-20
Status: Accepted

## Context
Dan's design system, [parts-bin](https://github.com/djwirz/parts-bin), publishes web components as `@djwirzz/components`, themed by the tokens this page already takes ([ADR 0004](0004-colour-tokens-come-from-a-published-package.md)). The page had its own connection text, status words, hidden live region, buttons and inputs. The first parts that match are the state pill, the announcer, the button and the field. This ADR covers the first two, in this change, and how all four are used. The button and the field follow in their own changes.

## Options considered
1. **Keep the hand-written markup.** Nothing to depend on, and the page stays the only place its parts are tested.
2. **Use the custom elements directly in React 19**, with a small file that types their tags.
3. **Wrap them for React** (`@lit/react` or our own wrappers). Typed props and events, at the cost of a dependency or code per element.

## Decision
Option 2. `src/main.tsx` imports one entry per part (`@djwirzz/components/state-pill`, `/announcer`), and `src/pb-elements.d.ts` declares the tags in JSX from the elements' own classes. Elements are set through properties, read with `onInput` and `ref`, and a form still submits through its own `onSubmit`.

- **The pill's vocabulary is closed.** `src/pill.ts` maps an auction's status and the stream's state to a pill. Two things it has no word for, a first connection and an auction not yet open, use its `info` state with our own label, and are asked of parts-bin as states.
- **One announcer, in the shell** (`App`), in the page from the first render. `AuctionPage` passes it each message the reducer in `live.ts` builds. A bid's own outcome stays in `bid-status`, tied to the form.
- **Tests select on the components' contract**, not their wording: the pill's `state` attribute, the announcer's `role="status"` region. Accessible names still work as before.
- **Pinned exactly**, like the tokens. The two packages move together: the components name their tokens version as a peer.
- **Our own packages skip pnpm's release-age hold.** `pnpm-workspace.yaml` lists `@djwirzz/*` in `minimumReleaseAgeExclude`, and `Dockerfile.web` copies it, so the image build sees it. Every other package keeps the default hold.

## Why
Web components are what parts-bin makes, and React 19 takes them without a wrapper, so a wrapper would be a dependency with no problem behind it. The release-age hold protects against a stranger's package being hijacked and caught within a day. These are Dan's own packages, and waiting a day for each release cost more than it protects.

## Consequences
- The pill, and later the button and field, look as parts-bin draws them, not as this page did. The page changes on purpose, and the demo GIF is stale until the redesign re-records it.
- A parts-bin release reaches the page only through a reviewed PR here, which runs both end-to-end jobs.
- The exclusion trusts whatever is published under `@djwirzz/` the moment it appears. If the npm account or the packages' publishing path were compromised, a bad release could be installed without delay. The pin and the PR to bump it are the review.
- The pill, the announcer and what they draw are in a shadow root; tests reach them through Playwright's own piercing.
