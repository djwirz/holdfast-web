import { useEffect, useReducer, useState, useSyncExternalStore } from 'react';
import { ApiError, api } from './api.ts';
import { type AuctionView, type StreamMessage, apply } from './live.ts';

export type Connection = 'connecting' | 'live' | 'reconnecting' | 'gone';

/** How long to wait before asking an API that didn't answer again. */
export const RETRY_MS = 2_000;

/**
 * The auction's live view over SSE. EventSource reconnects on its own and sends the last
 * event id, so the server resumes from Postgres; the reducer drops anything already seen.
 * It gives up for good on an error status, such as the proxy's 502 while the API restarts,
 * so then a new stream is opened, which starts from a fresh snapshot.
 */
export function useAuctionStream(auctionId: string): {
  view: AuctionView | null;
  connection: Connection;
} {
  const [view, dispatch] = useReducer(apply, null);
  const [connection, setConnection] = useState<Connection>('connecting');

  useEffect(() => {
    let source: EventSource;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let left = false;

    const open = () => {
      source = new EventSource(`/api/auctions/${auctionId}/events`);
      const on = (type: string, toMessage: (data: unknown) => StreamMessage) => {
        source.addEventListener(type, (e: MessageEvent<string>) => {
          dispatch(toMessage(JSON.parse(e.data) as unknown));
        });
      };
      on('snapshot', (data) => ({ type: 'snapshot', snapshot: data as never }));
      on('bid.accepted', (data) => data as StreamMessage);
      on('auction.closed', (data) => data as StreamMessage);
      source.onopen = () => {
        setConnection('live');
      };
      source.onerror = () => {
        setConnection('reconnecting');
        // Anything but CLOSED means it's retrying by itself.
        if (source.readyState === EventSource.CLOSED) void refused();
      };
    };

    // A stream's error doesn't say why, so ask: only "no such auction" is final.
    const refused = async () => {
      const gone = await api.auction(auctionId).then(
        () => false,
        (e: unknown) => e instanceof ApiError && e.status === 404,
      );
      if (left) return;
      if (gone) setConnection('gone');
      else retry = setTimeout(open, RETRY_MS);
    };

    open();
    return () => {
      left = true;
      clearTimeout(retry);
      source.close();
    };
  }, [auctionId]);

  return { view, connection };
}

/** The current path, kept in step with pushState navigation and the back button. */
export function usePath(): string {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener('popstate', notify);
      return () => {
        window.removeEventListener('popstate', notify);
      };
    },
    () => window.location.pathname,
  );
}

export function navigate(path: string): void {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** The time now, ticking each second, for countdowns. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1_000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
}
