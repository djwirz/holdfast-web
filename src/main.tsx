import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { type AuctionSummary, type Config, type Me, api } from './api.ts';
import { AuctionPage } from './AuctionPage.tsx';
import { Header } from './Header.tsx';
import { RETRY_MS, navigate, usePath } from './hooks.ts';
import { money } from './live.ts';
import { statusPill } from './pill.ts';
import '@djwirzz/tokens/holdfast.css';
import '@djwirzz/tokens/holdfast.compat.css';
import '@djwirzz/components/announcer';
import '@djwirzz/components/button';
import '@djwirzz/components/countdown';
import '@djwirzz/components/field';
import '@djwirzz/components/live-price';
import '@djwirzz/components/state-pill';
import type { PbAnnouncer } from '@djwirzz/components';
import './styles.css';

function App() {
  const path = usePath();
  const [config, setConfig] = useState<Config | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  // Counted, so that each failure schedules the next try.
  const [failures, setFailures] = useState(0);
  // The page's one live region, in place from the first render so the first message is heard.
  const announcer = useRef<PbAnnouncer>(null);
  const announce = useCallback((text: string) => {
    void announcer.current?.announce(text);
  }, []);

  const refresh = useCallback(() => {
    Promise.all([api.config(), api.me()]).then(
      ([c, m]) => {
        setConfig(c);
        setMe(m);
        setFailures(0);
      },
      () => {
        setFailures((n) => n + 1);
      },
    );
  }, []);
  useEffect(refresh, [refresh]);
  // The API may only be restarting, so keep asking until it answers.
  useEffect(() => {
    if (failures === 0) return;
    const timer = setTimeout(refresh, RETRY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [failures, refresh]);

  if (failures > 0) {
    return (
      <main>
        <p role="alert">The server isn’t answering. Trying again…</p>
      </main>
    );
  }
  if (!config) return <main aria-busy="true" />;

  const auctionId = /^\/auctions\/([0-9a-f-]{36})$/.exec(path)?.[1];
  const canBid = Boolean(me) && (!config.cardRequired || Boolean(me?.hasCard));
  return (
    <>
      <pb-announcer ref={announcer} />
      <Header config={config} me={me} onChange={refresh} />
      {auctionId ? (
        // Keyed by who's signed in, so the stream restarts and the snapshot says which
        // alias is yours.
        <AuctionPage
          key={`${auctionId}:${me?.user.login ?? ''}`}
          auctionId={auctionId}
          me={me}
          canBid={canBid}
          announce={announce}
        />
      ) : (
        <Home />
      )}
    </>
  );
}

function PillFor({ status }: { status: AuctionSummary['status'] }) {
  const pill = statusPill(status);
  return <pb-state-pill state={pill.state} label={pill.label ?? ''} />;
}

function Home() {
  const [auctions, setAuctions] = useState<AuctionSummary[] | null>(null);
  useEffect(() => {
    let retry: ReturnType<typeof setTimeout> | undefined;
    let left = false;
    const load = () => {
      api.auctions().then(
        (r) => {
          if (!left) setAuctions(r.auctions);
        },
        () => {
          if (!left) retry = setTimeout(load, RETRY_MS);
        },
      );
    };
    load();
    return () => {
      left = true;
      clearTimeout(retry);
    };
  }, []);
  return (
    <main>
      <h1>Auctions</h1>
      <p>
        Live auctions where a bid counts only once a card hold covers it. Stripe test mode: no real
        money moves.
      </p>
      {auctions === null ? (
        <p aria-busy="true">Loading…</p>
      ) : auctions.length === 0 ? (
        <p>No auctions right now.</p>
      ) : (
        <ul className="auction-list">
          {auctions.map((a) => (
            <li key={a.id}>
              <a
                href={`/auctions/${a.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/auctions/${a.id}`);
                }}
              >
                {a.title}
              </a>
              <PillFor status={a.status} />
              <span>{a.currentHigh === null ? 'no bids' : money(a.currentHigh)}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('missing #root');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
