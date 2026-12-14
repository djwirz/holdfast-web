// Before the run: the database is migrated (the web servers are already starting).
import { backend } from './backend.ts';

export default function globalSetup(): void {
  backend.migrate();
}
