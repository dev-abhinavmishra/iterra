import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { syncPrerenderInputs } from './prerender-sync.mjs';

test('prerender preserves stamped production assets but refreshes standalone SEO inputs', () => {
  const root = mkdtempSync(join(tmpdir(), 'iterra-prerender-'));
  try {
    const dist = join(root, 'dist');
    const shell = join(root, 'shell', 'dist');
    const publicDir = join(root, 'shell', 'public');
    for (const dir of [dist, shell, publicDir]) mkdirSync(dir, { recursive: true });
    writeFileSync(join(dist, 'index.html'), 'stamped shell');
    writeFileSync(join(dist, 'sw.js'), 'stamped worker');
    writeFileSync(join(shell, 'index.html'), 'unstamped shell');
    writeFileSync(join(publicDir, 'sw.js'), 'unstamped worker');
    syncPrerenderInputs(dist, root, true);
    assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), 'stamped shell');
    assert.equal(readFileSync(join(dist, 'sw.js'), 'utf8'), 'stamped worker');
    syncPrerenderInputs(dist, root, false);
    assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), 'unstamped shell');
    assert.equal(readFileSync(join(dist, 'sw.js'), 'utf8'), 'unstamped worker');
  } finally { rmSync(root, { recursive: true, force: true }); }
});
