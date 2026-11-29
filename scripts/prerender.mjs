/* prerender.mjs — post-build SEO pass over dist/.

   1. Emits the static marketing pages + sitemap (pure Node, always runs).
   2. Snapshots the rendered landing page into dist/index.html using a
      headless Chromium, so crawlers see real content instead of an empty
      #root. If no browser is available (e.g. a bare CI image) the SPA
      shell stays as-is — the page still carries full meta/OG/JSON-LD.

   Usage: node scripts/prerender.mjs [distDir]   (default: ./dist) */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeSeoPages } from './seo-pages.mjs';

const DIST = path.resolve(process.argv[2] || 'dist');
const SITE = 'https://iterrapp.vercel.app';
const PORT = 8901 + (process.pid % 500);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

function serve(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      try {
        const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        let file = path.join(root, url);
        if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
        if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
        if (!fs.existsSync(file)) {
          // SPA fallback, mirroring vercel.json
          file = path.join(root, 'index.html');
        }
        const ext = path.extname(file).toLowerCase();
        res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
      } catch (e) {
        res.writeHead(500); res.end(String(e));
      }
    });
    srv.listen(PORT, '127.0.0.1', () => resolve(srv));
  });
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Users/pmsma/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/opt/google/chrome/chrome',
  ].filter(Boolean);
  for (const p of candidates) if (fs.existsSync(p)) return p;
  // newest playwright chromium in the cache, any platform
  const cache = path.join(process.env.HOME || process.env.USERPROFILE || '', '.cache/ms-playwright');
  const winCache = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  for (const dir of [winCache, cache]) {
    try {
      const hits = fs.readdirSync(dir).filter((d) => d.startsWith('chromium-')).sort().reverse();
      for (const h of hits) {
        for (const rel of ['chrome-win64/chrome.exe', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
          const p = path.join(dir, h, rel);
          if (fs.existsSync(p)) return p;
        }
      }
    } catch { /* no cache dir */ }
  }
  return null;
}

/* Pages snapshotted into static HTML after the SPA loads them. The
   /marketing route renders the same bundle (main.tsx branches on
   pathname), so one browser pass covers both. */
const SNAPSHOTS = [
  {
    route: '/',
    file: 'index.html',
    wait: '.atlas-hero, main, #root > *',
  },
  {
    route: '/marketing',
    file: 'marketing/index.html',
    wait: '.marketing-page',
    meta: {
      title: 'Iterra — Your Studies, All Together',
      description:
        'Iterra is a free, local-first study workspace: planning, course-aware notes, spaced-repetition flashcards, a focus timer, and practice testing in one calm place. No account required.',
    },
  },
];

/* Replace one <head> tag wholesale — serialized DOM attribute order and
   quoting vary, so match the whole tag rather than a substring. */
function swapTag(html, re, tag) {
  return re.test(html) ? html.replace(re, tag) : html;
}

function applyMetaOverrides(html, { title, description }, route) {
  if (title) html = swapTag(html, /<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  if (description) {
    html = swapTag(html, /<meta[^>]*name="description"[^>]*>/, `<meta name="description" content="${description}" />`);
    html = swapTag(html, /<meta[^>]*property="og:description"[^>]*>/, `<meta property="og:description" content="${description}" />`);
    html = swapTag(html, /<meta[^>]*name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${description}" />`);
  }
  const url = `${SITE}${route === '/' ? '/' : route}`;
  html = swapTag(html, /<link[^>]*rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`);
  html = swapTag(html, /<meta[^>]*property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`);
  if (title) {
    html = swapTag(html, /<meta[^>]*property="og:title"[^>]*>/, `<meta property="og:title" content="${title}" />`);
    html = swapTag(html, /<meta[^>]*name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${title}" />`);
  }
  return html;
}

async function snapshotPages(base) {
  let chromium;
  try {
    ({ chromium } = await import('playwright-core'));
  } catch {
    console.log('prerender: playwright-core not installed — skipping page snapshots');
    return;
  }
  const exe = findBrowser();
  // executablePath when we found a binary; otherwise let playwright try a
  // system Chrome/Edge channel (CI images often ship one off-PATH).
  const attempts = exe
    ? [{ executablePath: exe }]
    : [{ channel: 'chrome' }, { channel: 'msedge' }, {}];
  const tryLaunch = async () => {
    for (const opts of attempts) {
      try {
        return await chromium.launch({ headless: true, ...opts });
      } catch { /* try the next */ }
    }
    return null;
  };
  let browser = await tryLaunch();
  if (!browser) {
    // Serverless-friendly chromium (@sparticuz/chromium ships a self-contained
    // binary built for Amazon Linux — the Vercel build image). Preferred over
    // downloading playwright's build, which then lacks system shared libs.
    try {
      const sparticuz = (await import('@sparticuz/chromium')).default;
      const exePath = await sparticuz.executablePath();
      browser = await chromium.launch({
        headless: true,
        executablePath: exePath,
        args: sparticuz.args,
      });
      console.log('prerender: using @sparticuz/chromium');
    } catch (e) {
      console.log(`prerender: sparticuz chromium unavailable (${String(e).split('\n')[0]})`);
    }
  }
  if (!browser) {
    // Last resort: install playwright's chromium + deps (works on dev boxes
    // and Ubuntu CI; AL2023 lacks apt so install-deps may fail — non-fatal).
    const require = createRequire(import.meta.url);
    let cli = null;
    try {
      // package.json is exported even when ./cli.js is not
      cli = path.join(path.dirname(require.resolve('playwright-core/package.json')), 'cli.js');
    } catch {
      try { cli = require.resolve('playwright-core/cli.js'); } catch { /* give up below */ }
    }
    if (!cli || !fs.existsSync(cli)) {
      console.log('prerender: playwright cli not resolvable — skipping page snapshots');
      return;
    }
    try {
      console.log('prerender: installing playwright chromium…');
      execFileSync(process.execPath, [cli, 'install', 'chromium'], {
        stdio: 'inherit',
        timeout: 300000,
      });
      browser = await tryLaunch();
      if (!browser) {
        // Browser downloaded but system libs may be missing — try deps once.
        console.log('prerender: chromium present but will not launch — installing deps…');
        execFileSync(process.execPath, [cli, 'install-deps', 'chromium'], {
          stdio: 'inherit',
          timeout: 300000,
        });
        browser = await tryLaunch();
      }
    } catch (e) {
      console.log(`prerender: browser install failed (${String(e).split('\n')[0]})`);
    }
  }
  if (!browser) {
    console.log('prerender: no usable browser — skipping page snapshots');
    return;
  }
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    for (const snap of SNAPSHOTS) {
      const page = await ctx.newPage();
      await page.goto(`${base}${snap.route}`, { waitUntil: 'load', timeout: 60000 });
      // wait for the page's hero, then settle fonts/lazy chunks/animations
      await page.waitForSelector(snap.wait, { timeout: 30000 });
      await page.waitForTimeout(4500);
      let html = await page.content();
      await page.close();

      // The SPA will hydrate over this snapshot on load. Keep the
      // iterra-build-id meta — the service worker validates it before
      // caching navigations for offline use.
      html = html.replace(/ data-moving="(?:true|false)"/, '');

      if (snap.meta) html = applyMetaOverrides(html, snap.meta, snap.route);

      // Make sure crawlers get absolute social URLs even if the source
      // index.html drifts — idempotent: only inject what's missing.
      const head = [];
      if (!html.includes('rel="canonical"')) head.push(`<link rel="canonical" href="${SITE}${snap.route}" />`);
      if (!html.includes('application/ld+json')) {
        head.push(`<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Iterra","url":"${SITE}/"}</script>`);
      }
      if (head.length) html = html.replace('</head>', `${head.join('\n')}\n</head>`);

      const out = path.join(DIST, snap.file);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, html);
      console.log(`prerender: snapshot written → dist/${snap.file}`);
    }
  } finally {
    await browser.close();
  }
}

(async () => {
  if (!fs.existsSync(DIST)) {
    console.log('prerender: dist/ not found — run npm run build first');
    process.exit(1);
  }
  // `npm run seo` skips the vite build, so shell/public assets (iterra-pages.js,
  // icons, og cards) can go stale in dist/. Sync them so previews match deploys.
  const pub = path.resolve('shell/public');
  if (fs.existsSync(pub)) {
    fs.cpSync(pub, DIST, { recursive: true });
  }
  // Same for the app shell itself: without this, dist/index.html keeps whatever
  // the last snapshot wrote and the landing prerender serves its own stale
  // output forever (old meta description, old hashed assets).
  const sh = path.resolve('shell/dist');
  if (fs.existsSync(sh)) {
    fs.cpSync(sh, DIST, { recursive: true });
  }
  writeSeoPages(DIST);

  const srv = await serve(DIST);
  try {
    await snapshotPages(`http://127.0.0.1:${PORT}`);
  } finally {
    srv.close();
  }
  console.log('prerender: done');
})();
