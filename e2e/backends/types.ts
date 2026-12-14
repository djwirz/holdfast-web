// What the tests need from an API behind the UI image. One implementation per API.
import type { ChildProcess } from 'node:child_process';

export interface Server {
  command: string;
  cwd: string;
  url: string;
  env: Record<string, string>;
}

export interface Backend {
  /** What must be running before the tests: the API on :3000 and anything it calls. */
  servers: (webOrigin: string) => Server[];
  /** Brings the database up to date, unless the servers' commands already do. */
  migrate: () => void;
  /** The login the API gives a dev sign-in as `name`, which the page shows. */
  devLogin: (name: string) => string;
  /** A fresh open auction ending in `seconds`. */
  seed: (seconds: number, title?: string) => { id: string; title: string };
  /**
   * Waits for the auction to settle, then checks its invariants against the payment fake's
   * record. `holds` is the line the checker prints when they all do.
   */
  check: (auctionId: string) => { ok: boolean; holds: string; output: string };
  /** One more API instance beside the run's, serving `webOrigin` on `port`. */
  startInstance: (webOrigin: string, port: number) => ChildProcess;
  /** Answers 200 once an instance is ready. Asked of the instance, not through the UI. */
  healthPath: string;
}
