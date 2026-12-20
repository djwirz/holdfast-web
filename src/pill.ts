// Which state pill says what (ADR 0005). The pill's vocabulary is closed, so the two things
// it has no word for yet (a first connection, an auction that hasn't opened) use its `info`
// state with our own label, rather than borrowing a state that means something else.
import type { AuctionStatus } from './contract.ts';
import type { Connection } from './hooks.ts';

export interface Pill {
  state: string;
  /** Only the `info` state takes wording of its own. */
  label?: string;
}

/** An auction's own status, as listed or once it has ended. */
export function statusPill(status: AuctionStatus): Pill {
  return status === 'scheduled' ? { state: 'info', label: 'Scheduled' } : { state: status };
}

/** What the auction page says about itself: how it ended, else how the stream is doing. */
export function auctionPill(status: AuctionStatus, ended: boolean, connection: Connection): Pill {
  if (ended) return statusPill(status);
  switch (connection) {
    case 'live':
      return { state: 'live' };
    case 'reconnecting':
      return { state: 'reconnecting' };
    case 'gone':
      return { state: 'offline' };
    case 'connecting':
      return { state: 'info', label: 'Connecting' };
  }
}
