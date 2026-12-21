# 6. The countdown and the price come from the components package, and the page keeps its own voice

Date: 2026-12-21
Status: Accepted

## Context
`@djwirzz/components` 0.9.0 adds `pb-countdown`, `pb-live-price` and `pb-dial` ([ADR 0005](0005-parts-come-from-the-components-package.md) covers how parts are taken). The page drew its countdown as a sentence rebuilt every second from `useNow()`, and its price as a styled paragraph. Taking the new parts raises four choices that are dear to undo once tests and styles lean on them.

## Options considered
1. **Adopt all three at once.** One review, but a failing test could belong to any of them.
2. **One change per part**, the countdown first, then the price, and the dial only if the page has a problem for it.
3. **Let the price and countdown speak for themselves**, through their own `announce` options, in place of the page's announcement.

## Decision
Option 2, and the page's announcement stays (against option 3).

- **The countdown first.** No test reads its words, and it lets `useNow()` go: the element keeps its own clock. The page chooses what it counts to (`endsAt` for an open auction, `startsAt` for a scheduled one), which way, and the bar's start; `src/countdown.ts` holds that choice, tested. A scheduled auction's date stays in the `caveat` slot, since the element does not format dates.
- **The page announces, not the parts.** The page already says each bid and the close once, through the one announcer, and a test checks it. The price's `announce` is left off, so a bid is not said twice. The countdown's own milestones (5 minutes, 1 minute, 10 seconds) are new speech and are kept; they go through the same announcer.
- **The price's test hook** moves onto the slotted text when the price is adopted: `data-testid` goes on the element inside the price, not on the host. With no bids the element has nothing to slot, so the smoke test will look at the host instead.
- **The dial is not adopted.** Nothing on this page needs a ring beside a countdown that already has a bar. The dial has no clock, so it would keep `useNow()` and a second timer, and its `summary` would give a screen reader the same time twice. Revisit if the page gets a problem the bar does not solve.

## Why
The page is the only place that knows what an auction is; the parts know how to show time and money honestly. Small changes keep each failure attributable, and the end-to-end suites against both APIs are the check on every one.

## Consequences
- The page changes on purpose: "Ends in about 4m 12s" becomes a caption over large time with a thin bar, and a minute before the end the caption says "Ending soon".
- Screen readers get three new milestone messages per auction. They share the announcer with bids, so a milestone can follow a bid closely.
- A part's own wording ("Ends in", "Starts in") is the part's to change; tests read its role and attributes.
- Deciding against the dial costs nothing now and is one small change to reverse.
