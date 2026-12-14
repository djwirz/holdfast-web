// Before the run: the database is migrated (the web servers are already starting).
import { execFileSync } from 'node:child_process';
import { serverDir, serverEnv } from '../playwright.config.ts';

export default function globalSetup(): void {
  execFileSync(process.execPath, ['src/db/migrate-cli.ts'], {
    cwd: serverDir,
    env: { ...process.env, ...serverEnv },
    stdio: 'inherit',
  });
}
