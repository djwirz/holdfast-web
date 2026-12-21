// What the page tells <pb-countdown> (ADR 0006). The element keeps the time and the words;
// the page picks the moment to count to, which way it counts, and how sure it is of the clock.
import type { AuctionSnapshot } from './contract.ts';
import type { Connection } from './hooks.ts';

/** The connection states the countdown (and the live price) understand. */
export type ClockState = 'connecting' | 'live' | 'reconnecting' | 'offline';

export interface CountdownProps {
  /** An ISO time: the end of an open auction, the start of one still scheduled. */
  target: string;
  mode: 'ends' | 'starts';
  /** When the span began, for the bar. Only given when it is known, never guessed. */
  from: string | null;
}

/** The stream's state in the components' words (the same ones the pill uses). */
export function clockState(connection: Connection): ClockState {
  return connection === 'gone' ? 'offline' : connection;
}

export function countdownFor(auction: AuctionSnapshot['auction']): CountdownProps {
  if (auction.status === 'scheduled') {
    return { target: auction.startsAt, mode: 'starts', from: null };
  }
  // Past its end and not yet closed, the element says "Ending now…" and waits.
  return { target: auction.endsAt, mode: 'ends', from: auction.startsAt };
}
