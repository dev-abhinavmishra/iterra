import path from 'path';
import fs from 'fs';
import { pathToFileURL } from 'url';
import { createRequire } from 'module';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/* Dev-only plugin: serve the Vercel-style serverless functions in the
   repo-root api/ during `vite dev`, so the integrated terrain runs locally
   with a single `npm run dev`. In production Vercel routes /api/* to the
   same files — there is no second copy. */
function devApiPlugin(): Plugin {
    const apiRoot = path.resolve(__dirname, '..', 'api');
    return {
        name: 'dev-api-routes',
        apply: 'serve',
        configureServer(server: ViteDevServer) {
            server.middlewares.use(async (req, res, next) => {
                const url = req.url || '';
                if (!url.startsWith('/api/')) return next();

                const route = url.split('?')[0].replace(/\/$/, '');
                const fileBase = path.join(apiRoot, route.replace(/^\/api/, ''));
                const candidate = ['.ts', '.js', '.mjs'].map(ext => fileBase + ext).find(f => fs.existsSync(f));
                if (!candidate) return next();

                const chunks: Buffer[] = [];
                req.on('data', (c: Buffer) => chunks.push(c));
                req.on('end', async () => {
                    let body: any = undefined;
                    if (chunks.length) {
                        const raw = Buffer.concat(chunks).toString('utf8');
                        try { body = JSON.parse(raw); } catch { body = raw; }
                    }

                    const resShim: any = {
                        statusCode: 200,
                        status(code: number) { this.statusCode = code; return this; },
                        setHeader(k: string, v: string) { res.setHeader(k, v); return this; },
                        json(obj: any) {
                            res.statusCode = this.statusCode;
                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify(obj));
                        },
                        send(data: any) { res.statusCode = this.statusCode; res.end(data); },
                        end(data?: any) { res.statusCode = this.statusCode; res.end(data); },
                    };
                    const reqShim: any = {
                        method: req.method,
                        headers: req.headers,
                        body,
                        query: Object.fromEntries(new URL(url, 'http://localhost').searchParams),
                        socket: { remoteAddress: req.socket?.remoteAddress },
                    };

                    try {
                        const mod = await server.ssrLoadModule(candidate);
                        await mod.default(reqShim, resShim);
                    } catch (err: any) {
                        console.error(`[dev-api] ${route} error:`, err);
                        res.statusCode = 500;
                        res.setHeader('Content-Type', 'application/json');
                        res.end(JSON.stringify({ error: err?.message || 'Internal Server Error' }));
                    }
                });
            });
        },
    };
}

/* The production SEO pass emits static resource pages; render those same
   pages during Vite development so their links do not fall through to the SPA. */
function devMarketingPages(): Plugin {
    return {
        name: 'dev-marketing-pages',
        apply: 'serve',
        async configureServer(server) {
            const seo = await import(/* @vite-ignore */ pathToFileURL(path.resolve(__dirname, '../scripts/seo-pages.mjs')).href);
            server.middlewares.use((req, res, next) => {
                if (req.method !== 'GET' && req.method !== 'HEAD') return next();
                const pathname = new URL(req.url || '/', 'http://localhost').pathname;
                const result = seo.resolveSeoRequest(pathname);
                if (!result) return next();
                res.statusCode = result.status;
                res.setHeader('Content-Type', result.type);
                res.end(req.method === 'HEAD' ? undefined : result.body);
            });
        },
    };
}

// Serve the OCR language model from the installed package, both in dev and production.
function ocrModel(): Plugin {
    const require = createRequire(import.meta.url);
    const { langPath } = require('@tesseract.js-data/eng') as { langPath: string };
    const model = path.join(langPath, 'eng.traineddata.gz');
    return {
        name: 'local-ocr-model',
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                if ((req.url || '').split('?')[0] !== '/ocr/eng.traineddata.gz') return next();
                if (!fs.existsSync(model)) {
                    res.statusCode = 500;
                    res.end('The bundled English OCR model is missing. Reinstall @tesseract.js-data/eng.');
                    return;
                }
                res.setHeader('Content-Type', 'application/octet-stream');
                res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
                const stream = fs.createReadStream(model);
                stream.on('error', error => {
                    console.error('[ocr] Could not read the English language model:', error);
                    if (!res.headersSent) res.statusCode = 500;
                    res.end('The English OCR model could not be read.');
                });
                stream.pipe(res);
            });
        },
        generateBundle() {
            if (!fs.existsSync(model)) throw new Error(`Missing bundled English OCR model at ${model}`);
            this.emitFile({ type: 'asset', fileName: 'ocr/eng.traineddata.gz', source: fs.readFileSync(model) });
        },
    };
}

export default defineConfig(({ mode }) => {
    /* env can live at the repo root (.env for the whole terrain) or in
       shell/ — root wins so one file configures apps AND api handlers. */
    const env = { ...loadEnv(mode, path.resolve(__dirname, '..'), ''), ...loadEnv(mode, '.', '') };

    // Provider/Supabase keys to the dev API handlers via process.env.
    for (const key of [
        'GROQ_API_KEY', 'GROQ_MODEL', 'GROQ_VISION_MODEL', 'GROQ_WHISPER_MODEL',
        'NVIDIA_API_KEY', 'NVIDIA_MODEL', 'NVIDIA_VISION_MODEL',
        'OPENROUTER_API_KEY', 'OPENROUTER_MODEL', 'OPENROUTER_VISION_MODEL',
        'GEMINI_API_KEY', 'GEMINI_MODEL', 'GEMINI_VISION_MODEL',
        'SUPABASE_URL', 'SUPABASE_KEY', 'DAILY_FREE_LIMIT',
        'ANON_IP_LIMIT_MULT', 'TRANSCRIBE_DAILY_LIMIT', 'TITLE_DAILY_LIMIT',
    ]) {
        if (env[key]) process.env[key] = env[key];
    }

    return {
        plugins: [react(), tailwindcss(), devApiPlugin(), devMarketingPages(), ocrModel()],
        build: {
            // The release build uses this source-keyed graph to generate the
            // service-worker's core/tool/feature precache policy. Keep hashed
            // output names out of ownership decisions; they change each build.
            manifest: true,
            rollupOptions: {
                output: {
                    // Keep dependencies of manual chunks out of app entries,
                    // so tool-only libraries stay off the cold workspace path.
                    onlyExplicitManualChunks: true,
                    /* keep the heavy document libs out of whatever chunk pulls
                       them first — they only ever run inside a place bundle,
                       so an explicit vendor split lets the entry stay lean and
                       lets two places share one copy instead of inlining each */
                    manualChunks(id) {
                        if (!id.includes('node_modules')) return;
                        if (id.includes('@tiptap') || id.includes('@tiptap/pm') || id.includes('prosemirror')) return 'vendor-tiptap';
                        if (id.includes('pdfjs-dist') || id.includes('pdf-lib')) return 'vendor-pdf';
                        if (id.includes('katex')) return 'vendor-katex';
                    },
                },
            },
        },
        define: {
            /* JSON.stringify(undefined) yields `undefined` — an unset key
               must inject the literal null so `if (!key)` guards behave. */
            'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY ?? null),
            'process.env.SUPABASE_URL': JSON.stringify(env.SUPABASE_URL ?? null),
            'process.env.SUPABASE_ANON_KEY': JSON.stringify(env.SUPABASE_ANON_KEY ?? null),
            'process.env.HCAPTCHA_SITE_KEY': JSON.stringify(env.HCAPTCHA_SITE_KEY ?? null),
        },
    };
});
