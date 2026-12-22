import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, SendHorizonal, X, Check, Clock, Play, SkipForward, ChevronDown, Loader2, PanelRight, PanelRightClose } from 'lucide-react';
import type { AiChatTurn } from './ai';
import {
  agentChat,
  executeAgentAction,
  needsConfirm,
  describeAction,
  placeLabel,
  type AgentAction,
  type ActionStatus,
} from './agent';
import type { Entity, StoreEntity, SharedField } from './hub';
import { PLACE_MAP } from './places';
import { Markdown } from './ui/Markdown';

/* ── Ask iterra ──────────────────────────────────────────────────────────
   The terrain's own assistant: one chat grounded in everything the mesh
   publishes — every entity index, canonical store row, and commons field.
   It answers questions AND proposes actions (file, plan, schedule, mark,
   open) that run through the hub's intake bus — each one shows up as a
   receipt underneath the reply, and anything hard to undo waits for an
   explicit approve. The app works fully without it: actions are help,
   never a requirement. */

interface ActionRun {
  id: string;
  action: AgentAction;
  status: ActionStatus;
  detail?: string;
  url?: string;
}

interface AskMessage extends AiChatTurn {
  /* hydrated rows keep their stored numeric id; fresh ones get 'm<n>'
     strings so a restarted counter can never collide with a stored id */
  id: number | string;
  pending?: boolean;
  provider?: string;
  actions?: ActionRun[];
}

const SUGGESTIONS = [
  'What should I review first today?',
  'Plan a study block for MTH tomorrow afternoon',
  'File my essay as an assignment due Friday',
];

const localISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* A compact digest of the whole terrain — titles, kinds, courses, links,
   and the local ids an action needs to aim at a real row (blockId,
   commitmentId, routineId…). Bounded hard: the endpoint caps context at
   ~50k chars and a huge library shouldn't crowd out the question. */
function terrainDigest(
  entities: StoreEntity[],
  indexes: Record<string, Entity[]>,
  shared: Record<string, SharedField>,
): string {
  const lines: string[] = [];
  const push = (s: string) => { if (lines.join('\n').length < 30000) lines.push(s); };

  const now = new Date();
  push(`## Today\n${now.toLocaleDateString('en-US', { weekday: 'long' })} ${localISO(now)} — resolve relative dates ('tomorrow', 'Friday') against this.`);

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

  /* courses first — every payload course/courseId resolves against these.
     The canonical key is what courseId fields want; the code is the
     friendly handle handlers also accept. */
  const courses = (entities || []).filter(e => e?.type === 'course' && e.title);
  const terms = (entities || []).filter(e => e?.type === 'term' && e.title);
  if (courses.length || terms.length) {
    push('## Courses & terms');
    for (const t of terms.slice(0, 8)) push(`- term ${t.title}${t.sub ? ` (${t.sub})` : ''} · id=${t.id}${t.key ? ` · key=${t.key}` : ''}`);
    for (const c of courses.slice(0, 30)) {
      push(`- course ${c.course || c.title} — ${c.title} · id=${c.id}${c.key ? ` · key=${c.key}` : ''}`);
    }
  }

  const seen = new Set<string>();
  const row = (
    app: string, type: string, title: string,
    extra: { sub?: string; course?: string; topic?: string; url?: string; id?: string; key?: string } = {},
  ) => {
    const sig = `${app}|${title}|${type}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    const place = PLACE_MAP[app]?.label || app;
    push(`- [${place}] ${type}: ${title}${extra.sub ? ` — ${extra.sub}` : ''}${extra.course ? ` · course ${extra.course}` : ''}${extra.topic ? ` · topic ${extra.topic}` : ''}${extra.id ? ` · id=${extra.id}` : ''}${extra.key ? ` · key=${extra.key}` : ''}${extra.url ? ` · ${extra.url}` : ''}`);
  };

  push('## Filed work (newest first, capped)');
  const ents = [...(entities || [])]
    .filter(e => e?.title && e.type !== 'course' && e.type !== 'term')
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 120);
  for (const e of ents) row(e.app, e.type, e.title!, { sub: e.sub, course: e.course, topic: e.topic, url: e.url, id: e.id, key: e.key });

  for (const [app, list] of Object.entries(indexes || {})) {
    for (const e of (list || []).slice(0, 60)) {
      if (!e?.title) continue;
      row(app, e.t || 'item', e.title, { sub: e.sub, course: e.course, topic: e.topic, url: e.url, id: e.id });
    }
  }
  return lines.join('\n');
}

const ASK_HISTORY_KEY = 'iterra.v1.ask.messages';
const ASK_HISTORY_MAX = 40;

/* receipts are JSON-safe, so they ride the sessionStorage history too —
   a reload keeps "what iterra did" visible. 'running' can't survive a
   reload honestly (the send may or may not have landed), so it comes back
   as an interrupted failure; 'awaiting' stays approvable — nothing ran yet. */
function hydrateMessage(m: any, idx: number): AskMessage | null {
  if (!m || typeof m !== 'object') return null;
  if (m.role !== 'user' && m.role !== 'assistant') return null;
  if (typeof m.text !== 'string' || !m.text.trim()) return null;
  const actions: ActionRun[] | undefined = Array.isArray(m.actions)
    ? m.actions
        .filter((r: any) => r && typeof r === 'object' && r.action && typeof r.action === 'object')
        .map((r: any, j: number) => ({
          id: typeof r.id === 'string' ? r.id : `h${idx}-${j}`,
          action: r.action as AgentAction,
          status: r.status === 'running' ? 'failed' : (r.status || 'done'),
          detail: r.status === 'running' ? 'Interrupted — check the place to confirm it landed.' : r.detail,
          url: typeof r.url === 'string' ? r.url : undefined,
        }))
        .filter((r: ActionRun) => ['awaiting', 'done', 'queued', 'failed', 'skipped'].includes(r.status))
    : undefined;
  return {
    id: typeof m.id === 'number' || typeof m.id === 'string' ? m.id : -(idx + 1),
    role: m.role,
    text: m.text,
    provider: typeof m.provider === 'string' ? m.provider : undefined,
    actions: actions?.length ? actions : undefined,
  };
}

/* ── one action receipt ────────────────────────────────────────────────── */

function ActionCard({
  run,
  onApprove,
  onSkip,
  onGo,
}: {
  run: ActionRun;
  onApprove: () => void;
  onSkip: () => void;
  onGo?: (url: string) => void;
}) {
  const { action, status, detail, url } = run;
  const title = describeAction(action);

  if (status === 'awaiting') {
    const preview = action.kind === 'send' && action.payload
      ? JSON.stringify(action.payload).slice(0, 140)
      : undefined;
    return (
      <div className="rounded-[5px] border border-[var(--color-accent)]/50 bg-[var(--color-accent-soft)]/60 px-2.5 py-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-[var(--color-ink)]">{title}</div>
            <div className="text-[10.5px] text-[var(--color-mute)]">
              {action.kind === 'send' ? `→ ${placeLabel(action.to)}` : action.url}
              {preview ? ` · ${preview}` : ''}
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={onApprove}
              className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--color-accent)] px-2 py-1 text-[10.5px] font-medium text-[var(--color-accent-fg)] hover:opacity-90 cursor-pointer"
            >
              <Play className="h-3 w-3" aria-hidden="true" /> Run
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--color-line)] px-2 py-1 text-[10.5px] text-[var(--color-mute)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <SkipForward className="h-3 w-3" aria-hidden="true" /> Skip
            </button>
          </div>
        </div>
      </div>
    );
  }

  const icon = status === 'done' ? <Check className="h-3 w-3 text-[var(--color-accent)]" />
    : status === 'queued' ? <Clock className="h-3 w-3 text-[var(--color-mute)]" />
    : status === 'running' ? <Loader2 className="h-3 w-3 animate-spin text-[var(--color-accent)]" />
    : <X className="h-3 w-3 text-[var(--color-faint)]" />;
  const tone = status === 'failed' || status === 'skipped' ? 'text-[var(--color-mute)]' : 'text-[var(--color-ink)]';

  return (
    <div className={`flex items-start gap-1.5 rounded-[4px] text-[11.5px] ${tone} ${status === 'running' ? 'bg-[var(--color-accent-soft)]/70 px-1.5 py-0.5 -mx-1.5' : ''}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0">
        <span className="font-medium">{title}</span>
        {detail && <span className="text-[var(--color-mute)]"> — {detail}</span>}
        {status === 'done' && url && onGo && (
          <>
            {' · '}
            <button
              type="button"
              onClick={() => onGo(url)}
              className="text-[var(--color-accent)] hover:underline cursor-pointer"
            >
              open ↗
            </button>
          </>
        )}
      </span>
    </div>
  );
}

export function AskIterra({
  entities,
  indexes,
  shared,
  onGo,
}: {
  entities: StoreEntity[];
  indexes: Record<string, Entity[]>;
  shared: Record<string, SharedField>;
  onGo?: (url: string) => void;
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
        .map((m, i) => hydrateMessage(m, i))
        .filter((m): m is AskMessage => !!m)
        .slice(-ASK_HISTORY_MAX);
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  /* while iterra acts, the chat docks to a sidebar so the work stays in
     view; the student can dock/undock any time */
  const [docked, setDocked] = useState(false);
  /* the working bar's "see actions" dropdown — live receipts collapse so
     a long batch doesn't bury the conversation */
  const [showRuns, setShowRuns] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(0);
  const runRef = useRef(0);
  /* fresh message ids carry a per-mount nonce — a stored 'm3' from an
     earlier visit can never collide with this session's 'm3' */
  const sessionRef = useRef(`s${Date.now().toString(36)}`);

  useEffect(() => {
    try {
      const clean = messages
        .filter((m) => !m.pending && m.text.trim())
        .slice(-ASK_HISTORY_MAX)
        .map((m) => ({
          id: m.id, role: m.role, text: m.text.slice(0, 20000), provider: m.provider,
          actions: m.actions?.map(r => ({
            id: r.id, action: r.action, status: r.status, detail: r.detail, url: r.url,
          })),
        }));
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

  /* the working clock — ticks only while a turn is in flight */
  useEffect(() => {
    if (!busy) { setElapsed(0); return; }
    const t0 = Date.now();
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, [busy]);

  /* the run executing right now — drives the working bar, the actions
     dropdown, and iterra's own cursor chip */
  const activeRun = useMemo(
    () => messages.flatMap(m => m.actions || []).find(r => r.status === 'running'),
    [messages],
  );
  const liveCount = useMemo(
    () => messages.reduce((n, m) => n + (m.actions || []).filter(r => r.status === 'running' || r.status === 'awaiting').length, 0),
    [messages],
  );

  /* patch one receipt wherever it lives — runs carry unique ids so a
     cleared/rebuilt message list can never write into the wrong row */
  const patchRun = (runId: string, patch: Partial<ActionRun>) => {
    setMessages(prev => prev.map(m =>
      m.actions?.some(r => r.id === runId)
        ? { ...m, actions: m.actions.map(r => (r.id === runId ? { ...r, ...patch } : r)) }
        : m,
    ));
  };

  const runAction = async (run: ActionRun) => {
    patchRun(run.id, { status: 'running', detail: undefined });
    const out = await executeAgentAction(run.action, { onGo });
    patchRun(run.id, { status: out.status, detail: out.detail, url: out.url });
    /* a queued send needs the navigation — a cold app only drains its
       intake when opened at the ?intake= url. Delay a beat so the final
       receipt status flushes to state + sessionStorage before the route
       change unmounts this card. */
    if (out.status === 'queued' && out.url && onGo) {
      const url = out.url;
      window.setTimeout(() => onGo(url), 450);
    }
    return out;
  };

  const approve = (run: ActionRun) => { if (run.status === 'awaiting') void runAction(run); };
  const skip = (run: ActionRun) => {
    if (run.status === 'awaiting') patchRun(run.id, { status: 'skipped', detail: 'Skipped.' });
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const history: AiChatTurn[] = messages
      .filter(m => !m.pending && m.text.trim())
      .map(m => ({ role: m.role, text: m.text }));
    const assistantId = `m${sessionRef.current}-${++idRef.current}`;
    setMessages(prev => [...prev, { id: `m${sessionRef.current}-${++idRef.current}`, role: 'user', text: q }, { id: assistantId, role: 'assistant', text: '', pending: true }]);
    setInput('');
    setBusy(true);
    const res = await agentChat(q, { context, history });
    if (res.error) {
      setBusy(false);
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = { id: assistantId, role: 'assistant', text: res.error! };
        return next;
      });
      return;
    }

    /* proposed actions become receipts: additive ones run immediately,
       confirm-gated ones wait for the student's approve/skip */
    const runs: ActionRun[] = res.actions.map(a => ({
      id: `r${sessionRef.current}-${++runRef.current}`,
      action: a,
      status: needsConfirm(a) ? 'awaiting' : 'running',
    }));
    /* the moment iterra starts acting, the chat becomes a sidebar so the
       work plays out in front of the student */
    if (runs.length) { setDocked(true); setShowRuns(true); }
    setMessages(prev => {
      const next = [...prev];
      next[next.length - 1] = {
        id: assistantId,
        role: 'assistant',
        text: res.message || 'Done.',
        provider: res.provider,
        actions: runs.length ? runs : undefined,
      };
      return next;
    });

    /* run the ungated actions in order; the last landing url wins the
       navigation (queued sends need it — a cold app only drains on open) */
    let lastUrl: string | undefined;
    for (const run of runs) {
      if (run.status !== 'running') continue;
      const out = await executeAgentAction(run.action, { onGo });
      if (out.url) lastUrl = out.url;
      patchRun(run.id, { status: out.status, detail: out.detail, url: out.url });
    }
    setBusy(false);
    /* same beat as runAction — let the last receipt land before the
       navigation unmounts the card (send.delivered may already have
       navigated for direct sends; this converges queued ones) */
    if (lastUrl && onGo) {
      const url = lastUrl;
      window.setTimeout(() => onGo(url), 450);
    }
  };

  return (
    <>
      {/* iterra's own cursor — a live marker naming the action being
          performed right now, parked clear of the docked sidebar */}
      {activeRun && (
        <div
          className="pointer-events-none fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--color-line-2)] bg-[var(--color-sheet)] py-1.5 pl-2 pr-3 shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
          role="status"
          aria-label={`Iterra is ${describeAction(activeRun.action)}`}
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-accent)] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-accent)]" />
          </span>
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <span className="max-w-[240px] truncate text-[11.5px] font-medium text-[var(--color-ink)]">
            Iterra → {describeAction(activeRun.action)}
          </span>
        </div>
      )}

      {/* mounted once at shell level — the card/sidebar survives route
          changes, so queued sends can navigate without killing the chat */}
      <section
        aria-label="Ask iterra"
        className={docked
          ? 'fixed inset-y-3 right-3 z-40 flex w-[min(400px,92vw)] flex-col rounded-[8px] border border-[var(--color-line-2)] bg-[var(--color-sheet)] shadow-[0_8px_30px_rgba(0,0,0,0.18)]'
          : 'anim-rise fixed bottom-[calc(1rem+var(--iterra-bottom-inset,0px))] right-4 z-40 flex max-h-[75vh] w-[min(400px,calc(100vw-2rem))] flex-col rounded-[8px] border border-[var(--color-line-2)] bg-[var(--color-sheet)] shadow-[0_8px_30px_rgba(0,0,0,0.18)]'}
      >
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2.5 px-4 py-3 text-left cursor-pointer"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--color-line)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-semibold text-[var(--color-ink)]">Ask iterra</span>
            <span className="block truncate text-[11.5px] text-[var(--color-mute)]">
              {open
                ? 'Your question and a workspace summary are sent to the AI provider'
                : 'Chat with everything on the terrain — it can also file, plan, and schedule for you'}
            </span>
          </span>
          <span className="shrink-0 text-[var(--color-faint)]" aria-hidden="true">
            {open ? <X className="h-4 w-4" /> : <SendHorizonal className="h-4 w-4" />}
          </span>
        </button>
        {open && (
          <button
            type="button"
            onClick={() => { setDocked(v => !v); setOpen(true); }}
            aria-label={docked ? 'Return chat to the card' : 'Dock chat as a sidebar'}
            title={docked ? 'Return to card' : 'Dock as sidebar'}
            className="flex w-9 shrink-0 cursor-pointer items-center justify-center border-l border-[var(--color-line)] text-[var(--color-faint)] hover:bg-[var(--color-paper)]/60 hover:text-[var(--color-ink)]"
          >
            {docked ? <PanelRightClose className="h-4 w-4" aria-hidden="true" /> : <PanelRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>

      {open && (
        <div className="flex min-h-0 flex-1 flex-col border-t border-[var(--color-line)] px-4 py-3">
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
            <div ref={scrollRef} className="mb-3 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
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
                        {m.actions && m.actions.length > 0 && (showRuns || !m.actions.some(r => r.status === 'running' || r.status === 'awaiting')) && (
                          <div className="mt-2 space-y-1.5 border-t border-[var(--color-line)] pt-2">
                            {m.actions.map(run => (
                              <ActionCard
                                key={run.id}
                                run={run}
                                onApprove={() => approve(run)}
                                onSkip={() => skip(run)}
                                onGo={onGo}
                              />
                            ))}
                          </div>
                        )}
                        {m.provider && <div className="mt-2 border-t border-[var(--color-line)] pt-1.5 text-[10px] text-[var(--color-faint)]">Answered with {m.provider}</div>}
                      </>
                    ) : m.text
                  )}
                </div>
              ))}
            </div>
          )}

          {/* the working bar — elapsed clock + a dropdown over the live
              action receipts while iterra performs them */}
          {activeRun && (
            <div className="mb-2 flex items-center gap-2 rounded-[5px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)]/50 px-2.5 py-1.5">
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--color-accent)]" aria-hidden="true" />
              <span className="shrink-0 text-[11.5px] font-semibold text-[var(--color-ink)]">
                Iterra is working — {elapsed}s
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-[var(--color-mute)]" title={describeAction(activeRun.action)}>
                {describeAction(activeRun.action)}
              </span>
              <button
                type="button"
                onClick={() => setShowRuns(v => !v)}
                aria-expanded={showRuns}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[10.5px] text-[var(--color-mute)] hover:text-[var(--color-ink)]"
              >
                {showRuns ? 'Hide actions' : `${liveCount} action${liveCount === 1 ? '' : 's'}`}
                <ChevronDown className={`h-3 w-3 transition-transform ${showRuns ? '' : '-rotate-90'}`} aria-hidden="true" />
              </button>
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
              placeholder="Ask — or ask it to do something: “file my essay”, “plan tomorrow”, “start a focus timer”…"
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
    </>
  );
}
