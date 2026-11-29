import fs from 'node:fs';
import path from 'node:path';

/** Standalone SEO runs refresh inputs; a production build already prepared and stamped them. */
export function syncPrerenderInputs(dist, root, prepared) {
  if (prepared) return;
  for (const directory of ['shell/public', 'shell/dist']) {
    const source = path.resolve(root, directory);
    if (fs.existsSync(source)) fs.cpSync(source, dist, { recursive: true });
  }
}
