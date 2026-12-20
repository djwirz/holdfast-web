import { describe, expect, it } from 'vitest';
import { auctionPill, statusPill } from './pill.ts';

describe('statusPill', () => {
  it('uses the pill state of the same name', () => {
    expect(statusPill('open')).toEqual({ state: 'open' });
    expect(statusPill('closed')).toEqual({ state: 'closed' });
    expect(statusPill('settled')).toEqual({ state: 'settled' });
  });

  it('words a scheduled auction itself, since the pill has no state for it', () => {
    expect(statusPill('scheduled')).toEqual({ state: 'info', label: 'Scheduled' });
  });
});

describe('auctionPill', () => {
  it('follows the stream while the auction runs', () => {
    expect(auctionPill('open', false, 'live')).toEqual({ state: 'live' });
    expect(auctionPill('open', false, 'reconnecting')).toEqual({ state: 'reconnecting' });
    expect(auctionPill('open', false, 'gone')).toEqual({ state: 'offline' });
  });

  it('says "Connecting" on the first connection, not "Reconnecting" or "Not known"', () => {
    expect(auctionPill('open', false, 'connecting')).toEqual({
      state: 'info',
      label: 'Connecting',
    });
  });

  it('says how it ended once it has, whatever the stream is doing', () => {
    expect(auctionPill('settled', true, 'reconnecting')).toEqual({ state: 'settled' });
    expect(auctionPill('closed', true, 'live')).toEqual({ state: 'closed' });
  });
});
