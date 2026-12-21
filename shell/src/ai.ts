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

const UNREACHABLE = 'The AI service isn’t reachable right now — check your connection and try again.';
const responseJson = async (res: Response): Promise<Record<string, unknown>> => {
  const data: unknown = await res.json().catch(() => ({}));
  return data && typeof data === 'object' ? data as Record<string, unknown> : {};
};

const post = async (url: string, body: unknown): Promise<Response> => {
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(UNREACHABLE);
  }
};

/** Inline AI action (/api/action) — summarize/expand/simplify/keypoints/
    flashcards/quiz/commitment over a passage of text. */
export const runAiAction = async (action: AiAction, text: string, context?: string): Promise<AiResult> => {
  const trimmed = (text || '').trim();
  if (!trimmed) return { content: '', error: 'Nothing to work on — add some text first.' };
  try {
    const res = await post('/api/action', { action, text: trimmed.slice(0, 50000), context });
    const data = await responseJson(res);
    if (!res.ok) return { content: '', error: typeof data.error === 'string' ? data.error : `AI request failed (${res.status})` };
    if (typeof data.content !== 'string' || !data.content.trim()) return { content: '', error: 'The AI service returned an empty answer. Try again.' };
    return { content: data.content.trim(), provider: typeof data.provider === 'string' ? data.provider : undefined };
  } catch (e: any) {
    return { content: '', error: e?.message || UNREACHABLE };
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
    });
    const data = await responseJson(res);
    if (!res.ok) return { content: '', error: typeof data.error === 'string' ? data.error : `AI request failed (${res.status})` };
    if (typeof data.content !== 'string' || !data.content.trim()) return { content: '', error: 'The AI service returned an empty answer. Try again.' };
    return { content: data.content.trim(), provider: typeof data.provider === 'string' ? data.provider : undefined };
  } catch (e: any) {
    return { content: '', error: e?.message || UNREACHABLE };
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
