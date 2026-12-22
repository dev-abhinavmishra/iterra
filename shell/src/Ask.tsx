import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, SendHorizonal, X } from 'lucide-react';
import { aiChat, type AiChatTurn } from './ai';
import type { Entity, StoreEntity, SharedField } from './hub';
import { PLACE_MAP } from './places';
import { Markdown } from './ui/Markdown';

/* ── Ask iterra ──────────────────────────────────────────────────────────
   The terrain's own assistant: one chat grounded in everything the mesh
   publishes — every entity index, canonical store row, and commons field.
   Answers cite what's actually on file; it never invents work. */

interface AskMessage extends AiChatTurn {
  pending?: boolean;
  provider?: string;
}

const SUGGESTIONS = [
  'What should I review first today?',
  'Summarize my open work by course',
  'What did I work on most recently?',
];

/* A compact digest of the whole terrain — titles, kinds, courses, links.
   Bounded hard: the chat endpoint caps context at ~50k chars and a huge
   library shouldn't crowd out the question itself. */
function terrainDigest(
  entities: StoreEntity[],
  indexes: Record<string, Entity[]>,
  shared: Record<string, SharedField>,
): string {
  const lines: string[] = [];
  const push = (s: string) => { if (lines.join('\n').length < 30000) lines.push(s); };

  const commons = Object.entries(shared || {})
    .filter(([, f]) => f && f.v != null && f.v !== '')
    .slice(0, 12)
    .map(([k, f]) => {
      const v = typeof f.v === 'object' ? JSON.stringify(f.v) : String(f.v);
      return `- ${k}: ${v.slice(0, 140)} (by ${f.by})`;
    });
  if (commons.length) {
    push('## Live commons');
    commons.forEach(push);
  }

  const seen = new Set<string>();
  const row = (app: string, type: string, title: string, sub?: string, course?: string, topic?: string, url?: string) => {
    const sig = `${app}|${title}|${type}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    const place = PLACE_MAP[app]?.label || app;
    push(`- [${place}] ${type}: ${title}${sub ? ` — ${sub}` : ''}${course ? ` · course ${course}` : ''}${topic ? ` · topic ${topic}` : ''}${url ? ` · ${url}` : ''}`);
  };

  push('## Filed work (newest first, capped)');
  const ents = [...(entities || [])]
    .filter(e => e?.title && e.type !== 'course' && e.type !== 'term')
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 120);
  for (const e of ents) row(e.app, e.type, e.title!, e.sub, e.course, e.topic, e.url);

  for (const [app, list] of Object.entries(indexes || {})) {
    for (const e of (list || []).slice(0, 60)) {
      if (!e?.title) continue;
      row(app, e.t || 'item', e.title, e.sub, e.course, e.topic, e.url);
    }
  }
  return lines.join('\n');
}

const ASK_HISTORY_KEY = 'iterra.v1.ask.messages';
const ASK_HISTORY_MAX = 40;

export function AskIterra({
  entities,
  indexes,
  shared,
}: {
  entities: StoreEntity[];
  indexes: Record<string, Entity[]>;
  shared: Record<string, SharedField>;
}) {
  const [open, setOpen] = useState(false);
  /* the conversation survives a reload within the tab — a student who
     asks, clicks a citation, and comes back shouldn't re-explain context.
     sessionStorage (not localStorage): chat is per-tab scratch space. */
  const [messages, setMessages] = useState<AskMessage[]>(() => {
    try {
      const raw = sessionStorage.getItem(ASK_HISTORY_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((m): m is AskMessage =>
          !!m && typeof m === 'object' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' && m.text.trim().length > 0)
        .slice(-ASK_HISTORY_MAX);
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const clean = messages
        .filter((m) => !m.pending && m.text.trim())
        .slice(-ASK_HISTORY_MAX)
        .map((m) => ({ role: m.role, text: m.text.slice(0, 20000), provider: m.provider }));
      if (clean.length) sessionStorage.setItem(ASK_HISTORY_KEY, JSON.stringify(clean));
      else sessionStorage.removeItem(ASK_HISTORY_KEY);
    } catch { /* storage unavailable or full — chat still works in-memory */ }
  }, [messages]);

  const context = useMemo(
    () => terrainDigest(entities, indexes, shared),
    [entities, indexes, shared],
  );

  /* the palette's "Ask the terrain" command pings this card open wherever
     the workspace is mounted. The command also navigates to Today first,
     so the ping can land before this card exists — the sessionStorage flag
     covers that ordering; whichever arrives first opens the card once. */
  useEffect(() => {
    const consumeFlag = () => {
      try {
        if (sessionStorage.getItem('iterra:ask-open') === '1') {
          sessionStorage.removeItem('iterra:ask-open');
          setOpen(true);
        }
      } catch { /* storage unavailable */ }
    };
    consumeFlag();
    const on = () => {
      try { sessionStorage.removeItem('iterra:ask-open'); } catch { /* ignore */ }
      setOpen(true);
    };
    window.addEventListener('iterra:ask-open', on);
    return () => window.removeEventListener('iterra:ask-open', on);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const history: AiChatTurn[] = messages
      .filter(m => !m.pending && m.text.trim())
      .map(m => ({ role: m.role, text: m.text }));
    setMessages(prev => [...prev, { role: 'user', text: q }, { role: 'assistant', text: '', pending: true }]);
    setInput('');
    setBusy(true);
    const res = await aiChat(q, { context, history });
    setBusy(false);
    setMessages(prev => {
      const next = [...prev];
      next[next.length - 1] = res.error
        ? { role: 'assistant', text: res.error }
        : { role: 'assistant', text: res.content || 'I couldn’t get a response. Try again.', provider: res.provider };
      return next;
    });
  };

  return (
    <section
      aria-label="Ask iterra"
      className="anim-rise rounded-[6px] border border-[var(--color-line-2)] bg-[var(--color-sheet)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left cursor-pointer"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--color-line)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-semibold text-[var(--color-ink)]">Ask iterra</span>
          <span className="block truncate text-[11.5px] text-[var(--color-mute)]">
            {open
              ? 'Your question and a workspace summary are sent to the AI provider'
              : 'Chat with everything on the terrain — notes, decks, slips, marks'}
          </span>
        </span>
        <span className="shrink-0 text-[var(--color-faint)]" aria-hidden="true">
          {open ? <X className="h-4 w-4" /> : <SendHorizonal className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <div className="border-t border-[var(--color-line)] px-4 py-3">
          {messages.length > 0 && (
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMessages([])}
                className="text-[11px] text-[var(--color-faint)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                Clear chat
              </button>
            </div>
          )}
          {messages.length === 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="rounded-[5px] border border-[var(--color-line)] bg-[var(--color-paper)]/70 px-2.5 py-1 text-[11.5px] text-[var(--color-mute)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {messages.length > 0 && (
            <div ref={scrollRef} className="mb-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={m.role === 'user'
                    ? 'ml-8 rounded-[6px] bg-[var(--color-accent-soft)] px-3 py-2 text-[12.5px] text-[var(--color-ink)]'
                    : 'mr-4 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-paper)]/60 px-3 py-2 text-[12.5px] text-[var(--color-ink)] whitespace-pre-wrap'}
                >
                  {m.pending ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--color-mute)]" aria-label="Thinking">
                      <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
                      Reading the terrain…
                    </span>
                  ) : (
                    m.role === 'assistant' ? (
                      <>
                        <Markdown value={m.text} />
                        {m.provider && <div className="mt-2 border-t border-[var(--color-line)] pt-1.5 text-[10px] text-[var(--color-faint)]">Answered with {m.provider}</div>}
                      </>
                    ) : m.text
                  )}
                </div>
              ))}
            </div>
          )}

          <form
            className="flex items-center gap-2"
            onSubmit={e => { e.preventDefault(); void send(input); }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask about your work — “what's due this week?”, “summarize MTH notes”…"
              aria-label="Ask iterra a question"
              className="min-w-0 flex-1 rounded-[5px] border border-[var(--color-line)] bg-[var(--color-paper)]/70 px-3 py-1.5 text-[12.5px] text-[var(--color-ink)] placeholder:text-[var(--color-faint)] focus:border-[var(--color-accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[5px] bg-[var(--color-accent)] text-[var(--color-accent-fg)] hover:opacity-90 disabled:opacity-40 cursor-pointer"
            >
              <SendHorizonal className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
