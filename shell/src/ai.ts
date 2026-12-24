/* Shared AI client — every place talks to the same serverless /api/*
   functions Margin's study-materials desk uses (Vercel routes them in
   production; vite's devApiPlugin serves them locally). One fetch shape,
   one error contract: failures come back as { error } on the result —
   callers render it, they never throw on a provider outage. */

export type AiAction =
  | 'summarize'
  | 'expand'
  | 'simplify'
  | 'keypoints'
  | 'flashcards'
  | 'quiz'
  | 'commitment';

export interface AiResult {
  content: string;
  provider?: string;
  /* set when the call failed — content is '' and callers must not treat
     it as model output */
  error?: string;
}

/* One client-side ceiling for every /api/* call — the server fails over
   between providers, each capped at 75s, so 110s lets a full failover
   finish while keeping a total outage from spinning forever. */
export const AI_TIMEOUT_MS = 110_000;
export const AI_UNREACHABLE_MESSAGE = 'The AI service isn’t reachable right now — check your connection and try again.';
export const AI_TIMEOUT_MESSAGE = 'Iterra took too long to answer — the AI providers are slow right now. Try again in a moment.';

/* ── Bring-your-own key ──────────────────────────────────────────────────
   Iterra's shared /api/* endpoints are the default — free, no setup. A
   student who hits provider rate limits can paste their own key in
   Settings → Iterra AI; it rides each request as `byok` and the server
   tries it before the shared pool. Stored only in this browser. */
export interface ByokConfig {
  provider: string;
  apiKey: string;
  model?: string;
  baseURL?: string;
}

const BYOK_KEY = 'iterra.v1.ai.byok';

export const BYOK_PROVIDERS = [
  { id: 'gemini', label: 'Google Gemini (AI Studio)' },
  { id: 'groq', label: 'Groq' },
  { id: 'openrouter', label: 'OpenRouter' },
  { id: 'nvidia', label: 'NVIDIA NIM' },
  { id: 'gateway', label: 'Vercel AI Gateway' },
  { id: 'custom', label: 'Custom OpenAI-compatible endpoint' },
] as const;

export function readByok(): ByokConfig | null {
  try {
    const raw = localStorage.getItem(BYOK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.apiKey !== 'string' || !parsed.apiKey.trim()) return null;
    return {
      provider: typeof parsed.provider === 'string' ? parsed.provider : 'gemini',
      apiKey: parsed.apiKey.trim(),
      model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model.trim() : undefined,
      baseURL: typeof parsed.baseURL === 'string' && parsed.baseURL.trim() ? parsed.baseURL.trim() : undefined,
    };
  } catch {
    return null;
  }
}

export function writeByok(cfg: ByokConfig | null): void {
  try {
    if (!cfg || !cfg.apiKey.trim()) localStorage.removeItem(BYOK_KEY);
    else localStorage.setItem(BYOK_KEY, JSON.stringify({
      provider: cfg.provider,
      apiKey: cfg.apiKey.trim(),
      model: cfg.model?.trim() || undefined,
      baseURL: cfg.baseURL?.trim() || undefined,
    }));
  } catch { /* storage unavailable — AI still works on the shared pool */ }
}

/** Normalize server/provider failures into student-facing copy. A missing
    server key is a setup state, not an error the student can fix mid-task —
    say plainly that the tools still work without AI. */
export const friendlyAiError = (raw: unknown, fallback = 'The AI service could not answer just now. Try again in a moment.'): string => {
  const msg = typeof raw === 'string' ? raw.trim() : '';
  if (!msg) return fallback;
  if (/no .*ai provider/i.test(msg)) return 'AI isn’t set up in this workspace yet. Every study tool still works without it.';
  return msg;
};

const responseJson = async (res: Response): Promise<Record<string, unknown>> => {
  const data: unknown = await res.json().catch(() => ({}));
  return data && typeof data === 'object' ? data as Record<string, unknown> : {};
};

const post = async (url: string, body: unknown): Promise<Response> => {
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new Error(e instanceof DOMException && e.name === 'TimeoutError' ? AI_TIMEOUT_MESSAGE : AI_UNREACHABLE_MESSAGE);
  }
};

/** Inline AI action (/api/action) — summarize/expand/simplify/keypoints/
    flashcards/quiz/commitment over a passage of text. */
export const runAiAction = async (action: AiAction, text: string, context?: string): Promise<AiResult> => {
  const trimmed = (text || '').trim();
  if (!trimmed) return { content: '', error: 'Nothing to work on — add some text first.' };
  try {
    const res = await post('/api/action', { action, text: trimmed.slice(0, 50000), context, byok: readByok() ?? undefined });
    const data = await responseJson(res);
    if (!res.ok) return { content: '', error: friendlyAiError(data.error, 'The AI service could not answer just now. Try again in a moment.') };
    if (typeof data.content !== 'string' || !data.content.trim()) return { content: '', error: 'The AI service returned an empty answer. Try again.' };
    return { content: data.content.trim(), provider: typeof data.provider === 'string' ? data.provider : undefined };
  } catch (e: any) {
    return { content: '', error: e?.message || AI_UNREACHABLE_MESSAGE };
  }
};

export interface AiChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

/** Grounded chat (/api/chat) — context is the source material the answer
    must stay inside (a note, a transcript, the terrain digest…). */
export const aiChat = async (
  userMessage: string,
  opts: { context?: string; history?: AiChatTurn[] } = {},
): Promise<AiResult> => {
  const msg = (userMessage || '').trim();
  if (!msg) return { content: '', error: 'Say something first.' };
  try {
    const res = await post('/api/chat', {
      userMessage: msg.slice(0, 20000),
      context: (opts.context || '').slice(0, 50000),
      history: (opts.history || []).slice(-40).map(h => ({ role: h.role, text: h.text.slice(0, 20000) })),
      byok: readByok() ?? undefined,
    });
    const data = await responseJson(res);
    if (!res.ok) return { content: '', error: friendlyAiError(data.error, 'The AI service could not answer just now. Try again in a moment.') };
    if (typeof data.content !== 'string' || !data.content.trim()) return { content: '', error: 'The AI service returned an empty answer. Try again.' };
    return { content: data.content.trim(), provider: typeof data.provider === 'string' ? data.provider : undefined };
  } catch (e: any) {
    return { content: '', error: e?.message || AI_UNREACHABLE_MESSAGE };
  }
};

/** Parse a JSON array the model returned (it sometimes wraps it in
    fences/prose). Same contract as margin's parseJsonArray. */
export const parseJsonArray = <T = any>(raw: string): T[] => {
  const cleaned = (raw || '').replace(/```(?:json)?/g, '').trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try { return JSON.parse(match[0]) as T[]; } catch { return []; }
};
