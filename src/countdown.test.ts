import { describe, expect, it } from 'vitest';
import { clockState, countdownFor } from './countdown.ts';

const auction = {
  id: 'a',
  title: 'Lot',
  status: 'open' as const,
  startsAt: '2026-12-21T10:00:00.000Z',
  endsAt: '2026-12-21T10:05:00.000Z',
  startingPrice: 500,
  minIncrement: 100,
  version: 1,
  minimumNextBid: 500,
};

describe('countdownFor', () => {
  it('counts down to the end of an open auction, with the bar from its start', () => {
    expect(countdownFor(auction)).toEqual({
      target: auction.endsAt,
      mode: 'ends',
      from: auction.startsAt,
    });
  });

  it('counts down to the start of a scheduled one, with no bar', () => {
    expect(countdownFor({ ...auction, status: 'scheduled' })).toEqual({
      target: auction.startsAt,
      mode: 'starts',
      from: null,
    });
  });

  it('keeps counting to the end while the API is still closing the auction', () => {
    expect(countdownFor({ ...auction, status: 'closed' }).mode).toBe('ends');
  });
});

describe('clockState', () => {
  it('passes the stream states through and calls a missing auction offline', () => {
    expect(clockState('connecting')).toBe('connecting');
    expect(clockState('live')).toBe('live');
    expect(clockState('reconnecting')).toBe('reconnecting');
    expect(clockState('gone')).toBe('offline');
  });
});
