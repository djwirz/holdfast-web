// What the public API and the SSE stream show (holdfast's spec §6). Copied from holdfast's
// shared/src/live.ts, with AuctionStatus from shared/src/rules.ts, at 18347f1 (ADR 0002).
// Both APIs must serve this shape; the end-to-end tests are what catch drift.
export type AuctionStatus = 'scheduled' | 'open' | 'closed' | 'settled';

export interface PublicBid {
  version: number;
  amount: number;
  /** "Bidder 3f9a": stable within one auction, unlinkable across auctions. */
  bidder: string;
  at: string;
}

export type AuctionEvent =
  | ({ type: 'bid.accepted' } & PublicBid)
  | {
      type: 'auction.closed';
      version: number;
      status: AuctionStatus;
      winner: string | null;
      amount: number | null;
    };

export interface AuctionSnapshot {
  auction: {
    id: string;
    title: string;
    status: AuctionStatus;
    startsAt: string;
    endsAt: string;
    startingPrice: number;
    minIncrement: number;
    version: number;
    minimumNextBid: number | null;
  };
  currentHigh: PublicBid | null;
  /** The most recent accepted bids, newest first. */
  recentBids: PublicBid[];
  /** The caller's own alias in this auction, if signed in. */
  you: string | null;
}
