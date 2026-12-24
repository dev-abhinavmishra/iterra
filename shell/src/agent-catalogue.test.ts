// Contract pin — the agent's verb catalogue must stay honest end to end:
//   1. api/agent.ts and shell/src/agent.ts must list the same actions.
//   2. Every catalogued action must appear as a registered intake key in the
//      live adapter for its place — otherwise an approved action sits pending
//      forever while the receipt says "Sent to …".
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');

const extractCatalogue = (src: string): Record<string, string[]> => {
  const block = src.match(/const SEND_ACTIONS[^=]*=\s*\{([\s\S]*?)\n\};/);
  if (!block) throw new Error('SEND_ACTIONS block not found');
  const out: Record<string, string[]> = {};
  for (const line of block[1].split('\n')) {
    const m = line.match(/^\s*([a-z]+):\s*\[([^\]]*)\]/);
    if (!m) continue;
    out[m[1]] = [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  }
  return out;
};

const ADAPTER_FILES: Record<string, string> = {
  syllabus: 'shell/src/apps/syllabus/lib/iterra-adapter.ts',
  timer: 'shell/src/apps/timer/lib/iterra-adapter.ts',
  boxed: 'shell/src/apps/boxed/iterra-adapter.ts',
  rhythm: 'shell/src/apps/rhythm/lib/iterra-adapter.ts',
  flashcards: 'shell/src/apps/flashcards/iterra-adapter.ts',
  margin: 'shell/src/apps/margin/iterra-adapter.ts',
  ink: 'shell/src/apps/ink/lib/iterra-adapter.ts',
  proof: 'shell/src/apps/proof/lib/iterra-adapter.ts',
  gradestack: 'shell/src/apps/gradestack/lib/iterra-adapter.ts',
};

const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('agent verb catalogue', () => {
  it('api/agent.ts and shell/src/agent.ts list the same places and actions', () => {
    const server = extractCatalogue(read('api/agent.ts'));
    const client = extractCatalogue(read('shell/src/agent.ts'));
    expect(client).toEqual(server);
  });

  it('every catalogued action has a handler in its live adapter', () => {
    const catalogue = extractCatalogue(read('shell/src/agent.ts'));
    const missing: string[] = [];
    for (const [place, actions] of Object.entries(catalogue)) {
      const file = ADAPTER_FILES[place];
      expect(file, `no adapter path mapped for ${place}`).toBeTruthy();
      const src = read(file);
      for (const action of actions) {
        if (!src.includes(`'${action}'`) && !src.includes(`"${action}"`)) {
          missing.push(`${place}:${action} (${file})`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
