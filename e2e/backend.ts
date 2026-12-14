// The API behind the UI image for this run: E2E_API is `holdfast` (the default) or
// `holdfast-ex`.
import { holdfastEx } from './backends/holdfast-ex.ts';
import { holdfast } from './backends/holdfast.ts';
import type { Backend } from './backends/types.ts';

const backends: Record<string, Backend> = { holdfast, 'holdfast-ex': holdfastEx };
const name = process.env['E2E_API'] || 'holdfast';
const chosen = backends[name];
if (!chosen) throw new Error(`E2E_API is holdfast or holdfast-ex, not ${name}`);

export const backend: Backend = chosen;
