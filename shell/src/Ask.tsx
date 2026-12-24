import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, SendHorizonal, X, Check, Clock, Play, SkipForward, ChevronDown, Loader2, PanelRight, PanelRightClose } from 'lucide-react';
import type { AiChatTurn } from './ai';
import {
  agentChat,
  executeAgentAction,
  needsConfirm,
  describeAction,
  placeLabel,
  type AgentAction,
  type ActionOutcome,
  type ActionStatus,
} from './agent';
import type { Entity, StoreEntity, SharedField } from './hub';
import { PLACE_MAP } from './places';
import { Markdown } from './ui/Markdown';
import { ASK_OPEN_KEY, ASK_PROMPT_KEY } from './ask-bridge';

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

/** What the student is looking at right now — the shell passes the active
    place, course context and resolved open object so "this" in a question
    has a real referent. */
export interface AskView {
  place?: { id: string; label: string };
  course?: string;
  object?: {
    app: string;
    type: string;
    id: string;
    title: string;
    course?: string;
    courseId?: string;
    url?: string;
    key?: string;
  };
}

interface AskMessage extends AiChatTurn {
  /* hydrated rows keep their stored numeric id; fresh ones get 'm<n>'
     strings so a restarted counter can never collide with a stored id */
  id: number | string;
  pending?: boolean;
  provider?: string;
  actions?: ActionRun[];
  /** tappable next-step prompts — only the newest reply's are shown */
  suggestions?: string[];
  /** the question that failed — renders a Try again button and keeps the
      failure notice out of model history */
  retry?: string;
}

const SUGGESTIONS = [
  'Brief my day — what’s due and what should I focus on?',
  'How am I doing in my courses — any grades to worry about?',
  'How much have I actually studied this week?',
  'Plan a study block for tomorrow afternoon',
  'File my essay as an assignment due Friday',
];

/* rotating status lines while the model reads the terrain — the wait
   feels like work, not a frozen spinner */
const THINKING = [
  'Reading the terrain…',
  'Weighing what it can do…',
  'Drafting the steps…',
];

const localISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* A compact digest of the whole terrain — titles, kinds, courses, links,
   and the local ids an action needs to aim at a real row (blockId,
   commitmentId, routineId…). Bounded hard: the endpoint caps context at
   ~50k chars and a huge library shouldn't crowd out the question. */
export function terrainDigest(
  entities: StoreEntity[],
  indexes: Record<string, Entity[]>,
  shared: Record<string, SharedField>,
  view?: AskView,
): string {
  const lines: string[] = [];
  const push = (s: string) => { if (lines.join('\n').length < 30000) lines.push(s); };

  const now = new Date();
  push(`## Today\n${now.toLocaleDateString('en-US', { weekday: 'long' })} ${localISO(now)} — resolve relative dates ('tomorrow', 'Friday') against this.`);

  /* where the student is right now — "this", "here", "the open deck"
     resolve against this section instead of guessing from the dump */
  if (view && (view.place || view.course || view.object)) {
    push('## Current view — where the student is right now');
    if (view.place) push(`- place: ${view.place.label}${view.place.id ? ` (${view.place.id})` : ''}`);
    if (view.course) push(`- course context: ${view.course}`);
    if (view.object) {
      const o = view.object;
      const place = PLACE_MAP[o.app]?.label || o.app;
      push(`- open ${o.type}: ${o.title} · [${place}]${o.id ? ` · id=${o.id}` : ''}${o.course ? ` · course ${o.course}` : ''}${o.key ? ` · key=${o.key}` : ''}${o.url ? ` · ${o.url}` : ''}`);
    }
  }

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
  /* scalar facts from an entity's data blob — due dates, statuses, grades,
     planned slots. Without these the model sees titles but not WHEN anything
     is due, which is most of what a study companion is asked. Capped hard:
     the digest is context, not a database dump. */
  const DATA_SKIP = new Set(['id', 'key', 'app', 'type', 'materialRef', 'commitmentId', 'courseId', 'taskId', 'blockId', 'routineId', 'origin', 'createdAt', 'updatedAt', 'completedAt', 'lastWorkedAt', 'url', 'excerpt']);
  const facts = (data: unknown): string => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return '';
    const parts: string[] = [];
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (parts.length >= 6 || DATA_SKIP.has(k)) continue;
      if (typeof v === 'string') {
        const s = v.trim();
        if (s && s.length <= 48 && !/^[a-z]+:[a-z]+:/.test(s)) parts.push(`${k}=${s}`);
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        parts.push(`${k}=${v}`);
      } else if (typeof v === 'boolean' && v) {
        parts.push(k);
      }
    }
    return parts.length ? ` · ${parts.join(' ')}` : '';
  };
  const row = (
    app: string, type: string, title: string,
    extra: { sub?: string; course?: string; topic?: string; url?: string; id?: string; key?: string; facts?: string; excerpt?: string } = {},
  ) => {
    const sig = `${app}|${title}|${type}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    const place = PLACE_MAP[app]?.label || app;
    /* excerpt = a bounded window into a note's body (published as
       data.excerpt) — the agent's only look inside a page, capped so a
       library of long notes can't crowd out the rest of the digest */
    const ex = extra.excerpt ? ` — “${extra.excerpt.slice(0, 200)}${extra.excerpt.length > 200 ? '…' : ''}”` : '';
    push(`- [${place}] ${type}: ${title}${extra.sub ? ` — ${extra.sub}` : ''}${extra.course ? ` · course ${extra.course}` : ''}${extra.topic ? ` · topic ${extra.topic}` : ''}${extra.id ? ` · id=${extra.id}` : ''}${extra.key ? ` · key=${extra.key}` : ''}${extra.facts ? extra.facts : ''}${ex}${extra.url ? ` · ${extra.url}` : ''}`);
  };

  /* ── attention: the computed shortlist a "brief my day" actually needs.
     Raw entity rows are newest-first and capped — a deadline three weeks
     out can age out of the dump entirely, so the things that matter get
     their own section derived from the same data. */
  const todayKey = localISO(now);
  const dayMs = 86400000;
  /* 'YYYY-MM-DD' strings are already civil dates; anything else (an ISO
     instant like commitment dueAt) must convert to local time first —
     slicing the UTC prefix lands a day late for timezones behind UTC */
  const dateOf = (v: unknown): string => {
    if (typeof v !== 'string' || !v.trim()) return '';
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? '' : localISO(d);
  };
  const commitments = (entities || []).filter(e => e?.type === 'commitment' && e.title);
  const blocks = (entities || []).filter(e => e?.type === 'block' && e.app === 'syllabus' && e.title);
  /* routines still owed today — rhythm publishes checkInPending on the
     day's entity, so this is the register's own answer, not a guess */
  const pendingRoutines = (entities || []).filter(e =>
    e?.app === 'rhythm' && e?.type === 'routine' && (e.data as any)?.checkInPending === true,
  );
  const open = commitments.filter(c => {
    const st = (c.data as any)?.status;
    return st !== 'done' && st !== 'dropped';
  });
  const isOverdue = (c: StoreEntity) => { const d = dateOf((c.data as any)?.dueAt); return !!d && d < todayKey; };
  const dueDate = (c: StoreEntity) => dateOf((c.data as any)?.dueAt);
  const overdue = open.filter(isOverdue).sort((a, b) => dueDate(a).localeCompare(dueDate(b)));
  const soon = open.filter(c => { const d = dueDate(c); return d && d >= todayKey && d <= localISO(new Date(now.getTime() + 7 * dayMs)); })
    .sort((a, b) => dueDate(a).localeCompare(dueDate(b)));
  const todaysBlocks = blocks.filter(b => dateOf((b.data as any)?.plannedDate) === todayKey);
  const missed = blocks.filter(b => (b.data as any)?.state === 'missed' || (b.data as any)?.state === 'deferred');
  if (overdue.length || soon.length || todaysBlocks.length || missed.length || pendingRoutines.length) {
    push('## Attention — computed from the store (trust these over guessing)');
    if (pendingRoutines.length) {
      const names = pendingRoutines.slice(0, 5).map(r => r.title).filter(Boolean).join(', ');
      push(`- register: ${pendingRoutines.length} routine${pendingRoutines.length > 1 ? 's' : ''} still open today — ${names}${pendingRoutines.length > 5 ? ', …' : ''}`);
    }
    for (const c of overdue.slice(0, 10)) {
      push(`- OVERDUE ${dueDate(c)} · ${c.course || 'course?'}: ${c.title} · id=${c.id}`);
    }
    for (const c of soon.slice(0, 12)) {
      push(`- due ${dueDate(c)} · ${c.course || 'course?'}: ${c.title} · id=${c.id}`);
    }
    for (const b of todaysBlocks.slice(0, 12)) {
      const d = b.data as any;
      push(`- today ${d?.plannedStart || '?'} · ${b.course || 'course?'}: ${b.title} · ${d?.state || 'planned'} · id=${b.id}`);
    }
    for (const b of missed.slice(0, 8)) {
      const d = b.data as any;
      push(`- ${d?.state === 'deferred' ? 'deferred' : 'MISSED'} ${dateOf(d?.plannedDate) || '?'} · ${b.course || 'course?'}: ${b.title} · id=${b.id}`);
    }
  }

  /* ── grades: per-course rollups so "how am I doing in X?" is answerable
     without the model averaging rows itself. Two sources feed it:
     gradestack's scanned sheets (data.pct, needsReview excluded — a
     flagged sheet isn't a grade yet) and syllabus commitments carrying a
     returned score (data.grade, only once status is done). Both are
     0–100, so a course fed by both pools honestly into one average. */
  const gradRows = (entities || []).filter(e => e?.app === 'gradestack' && e?.type === 'grade');
  const returned = commitments.filter(c => c.data && typeof (c.data as any).grade === 'number' && (c.data as any).status === 'done');
  if (gradRows.length || returned.length) {
    const byCourse = new Map<string, { sum: number; n: number }>();
    const add = (course: string | undefined, pct: number) => {
      const k = (course || '').trim() || 'course?';
      const cur = byCourse.get(k) ?? { sum: 0, n: 0 };
      cur.sum += pct;
      cur.n += 1;
      byCourse.set(k, cur);
    };
    for (const g of gradRows) {
      const d = g.data as any;
      if (d?.needsReview === true || typeof d?.pct !== 'number' || !Number.isFinite(d.pct)) continue;
      add(g.course, d.pct);
    }
    for (const c of returned) add(c.course, (c.data as any).grade);
    if (byCourse.size) {
      push('## Grades — computed averages (trust these over averaging rows yourself)');
      for (const [course, agg] of [...byCourse.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 10)) {
        push(`- ${course}: ${Math.round(agg.sum / agg.n)}% avg across ${agg.n} graded item${agg.n === 1 ? '' : 's'}`);
      }
    }
  }

  /* ── focus: completed timer sessions rolled up — "how much did I study"
     is a sum, not a row scan. Sessions carry data.minutes + endedAt (epoch
     ms); window is the last 7 days plus today separately. */
  const sessions = (entities || []).filter(e =>
    e?.app === 'timer' && e?.type === 'session' &&
    typeof (e.data as any)?.minutes === 'number' && (e.data as any).minutes > 0,
  );
  if (sessions.length) {
    const endedOf = (e: StoreEntity) => {
      const v = (e.data as any)?.endedAt;
      return typeof v === 'number' && Number.isFinite(v) ? v : (e.createdAt || 0);
    };
    const weekAgo = now.getTime() - 7 * dayMs;
    const recent = sessions.filter(e => endedOf(e) >= weekAgo);
    if (recent.length) {
      const fmt = (mins: number) => mins >= 60 ? `${Math.floor(mins / 60)}h ${String(Math.round(mins % 60)).padStart(2, '0')}m` : `${Math.round(mins)}m`;
      const total = recent.reduce((a, e) => a + (e.data as any).minutes, 0);
      const todayMin = recent.filter(e => { const d = new Date(endedOf(e)); return localISO(d) === todayKey; })
        .reduce((a, e) => a + (e.data as any).minutes, 0);
      push('## Focus — computed from the store');
      push(`- last 7 days: ${fmt(total)} across ${recent.length} session${recent.length === 1 ? '' : 's'}${todayMin ? ` · today ${fmt(todayMin)}` : ''}`);
      const byCourse = new Map<string, number>();
      for (const e of recent) {
        const k = (e.course || 'unfiled').trim() || 'unfiled';
        byCourse.set(k, (byCourse.get(k) ?? 0) + (e.data as any).minutes);
      }
      const top = [...byCourse.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
      if (top.length) push(`- by course: ${top.map(([c, m]) => `${c} ${fmt(m)}`).join(' · ')}`);
    }
  }

  push('## Filed work (newest first, capped)');
  const ents = [...(entities || [])]
    .filter(e => e?.title && e.type !== 'course' && e.type !== 'term')
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 120);
  for (const e of ents) {
    const ex = (e.data as any)?.excerpt;
    row(e.app, e.type, e.title!, {
      sub: e.sub, course: e.course, topic: e.topic, url: e.url, id: e.id, key: e.key,
      facts: facts(e.data),
      excerpt: typeof ex === 'string' && ex.trim() ? ex.trim() : undefined,
    });
  }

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

/* A failed reply carries the student's question in `retry`; the question
   itself is the user bubble right before it. Retrying must drop BOTH so the
   question appears once in the chat and once in model history — never twice. */
export function withoutFailedTurn<T extends { id: number | string; role: string }>(
  messages: T[],
  retryId: string | number,
): T[] {
  const idx = messages.findIndex(m => m.id === retryId);
  if (idx < 0 || messages[idx].role !== 'assistant') return messages;
  const start = idx > 0 && messages[idx - 1].role === 'user' ? idx - 1 : idx;
  return [...messages.slice(0, start), ...messages.slice(idx + 1)];
}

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
    suggestions: Array.isArray(m.suggestions)
      ? m.suggestions.filter((s: unknown) => typeof s === 'string' && s.trim()).slice(0, 4)
      : undefined,
    retry: typeof m.retry === 'string' && m.retry.trim() ? m.retry : undefined,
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
              {action.kind === 'send' ? `→ ${placeLabel(action.to)}` : action.kind === 'open' ? action.url : `search: ${action.query}`}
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
      {/* keyed by status — each transition pops the glyph in fresh */}
      <span key={status} className="mt-0.5 inline-flex shrink-0 anim-pop">{icon}</span>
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
  view,
  onGo,
}: {
  entities: StoreEntity[];
  indexes: Record<string, Entity[]>;
  shared: Record<string, SharedField>;
  view?: AskView;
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
  const [thinkIdx, setThinkIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  /* the header trigger mounts into a slot in the workspace chrome —
     found once on mount (the slot renders earlier in the same tree) */
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const idRef = useRef(0);
  const runRef = useRef(0);
  /* hard guard against a double-click landing two sends before `busy`
     re-renders (matters most for Try again, which would duplicate the turn) */
  const sendingRef = useRef(false);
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
          suggestions: m.suggestions?.slice(0, 4),
          retry: m.retry,
        }));
      if (clean.length) sessionStorage.setItem(ASK_HISTORY_KEY, JSON.stringify(clean));
      else sessionStorage.removeItem(ASK_HISTORY_KEY);
    } catch { /* storage unavailable or full — chat still works in-memory */ }
  }, [messages]);

  const context = useMemo(
    () => terrainDigest(entities, indexes, shared, view),
    [entities, indexes, shared, view],
  );

  /* the palette's "Ask the terrain" command pings this card open wherever
     the workspace is mounted. The command also navigates to Today first,
     so the ping can land before this card exists — the sessionStorage flag
     covers that ordering; whichever arrives first opens the card once. */
  useEffect(() => {
    const consumeFlag = () => {
      try {
        if (sessionStorage.getItem(ASK_OPEN_KEY) === '1') {
          sessionStorage.removeItem(ASK_OPEN_KEY);
          setOpen(true);
        }
      } catch { /* storage unavailable */ }
    };
    consumeFlag();
    const on = () => {
      try { sessionStorage.removeItem(ASK_OPEN_KEY); } catch { /* ignore */ }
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
  /* actions parked on an approval — surfaced as a badge on the header
     trigger so a closed popover still says "iterra needs you" */
  const awaitCount = useMemo(
    () => messages.reduce((n, m) => n + (m.actions || []).filter(r => r.status === 'awaiting').length, 0),
    [messages],
  );
  const pending = messages.length > 0
    && messages[messages.length - 1].role === 'assistant'
    && messages[messages.length - 1].pending === true;

  useEffect(() => {
    setSlot(document.getElementById('iterra-ask-slot'));
  }, []);

  /* popover dismiss: Esc or a press outside panel + trigger closes it —
     the docked sidebar is a workspace, not a popover, so it stays */
  useEffect(() => {
    if (!open || docked) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      if (sectionRef.current?.contains(t) || t.closest('[data-ask-iterra]')) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, docked]);

  /* rotate the thinking line while the model reads the terrain */
  useEffect(() => {
    if (!pending) { setThinkIdx(0); return; }
    const t = window.setInterval(() => setThinkIdx(i => (i + 1) % THINKING.length), 1800);
    return () => window.clearInterval(t);
  }, [pending]);

  /* a surface (the morning card on Today, a guide deep-link…) can ask
     iterra to open AND send a prompt — the prompt waits in sessionStorage
     until the chat is actually open, then fires once */
  const promptSentRef = useRef(false);
  useEffect(() => {
    if (!open || promptSentRef.current || busy) return;
    try {
      const p = sessionStorage.getItem(ASK_PROMPT_KEY);
      if (p) {
        sessionStorage.removeItem(ASK_PROMPT_KEY);
        promptSentRef.current = true;
        void send(p);
      }
    } catch { /* storage unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, busy]);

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
    const out = await executeAgentAction(run.action, { onGo, entities });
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

  const send = async (text: string, retryId?: string | number) => {
    const q = text.trim();
    if (!q || busy || sendingRef.current) return;
    sendingRef.current = true;
    /* a retry reuses the failed turn's place in line: the old user bubble
       and its error reply are removed first, so the question exists once in
       the chat and once in model history */
    const base = retryId !== undefined ? withoutFailedTurn(messages, retryId) : messages;
    /* history carries what iterra DID, not just what it said — receipts
       become a bracketed line so the model remembers its own actions
       across turns instead of offering to file the same thing twice */
    const history: AiChatTurn[] = base
      .filter(m => !m.pending && !m.retry && m.text.trim())
      .map(m => {
        const acts = m.actions?.length
          ? `\n[iterra actions: ${m.actions.map(r => `${describeAction(r.action)} → ${r.status}`).join('; ')}]`
          : '';
        return { role: m.role, text: m.text + acts };
      });
    const userId = `m${sessionRef.current}-${++idRef.current}`;
    const assistantId = `m${sessionRef.current}-${++idRef.current}`;
    setMessages(prev => [
      ...(retryId !== undefined ? withoutFailedTurn(prev, retryId) : prev),
      { id: userId, role: 'user', text: q },
      { id: assistantId, role: 'assistant', text: '', pending: true },
    ]);
    setInput('');
    setBusy(true);
    const res = await agentChat(q, { context, history });
    if (res.error) {
      sendingRef.current = false;
      setBusy(false);
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = { id: assistantId, role: 'assistant', text: res.error!, retry: q };
        return next;
      });
      return;
    }

    /* proposed actions become receipts: additive ones (and lookups) run
       immediately, confirm-gated ones wait for the student's approve/skip;
       a follow-up reply may not chain a second lookup */
    const makeRun = (a: AgentAction, lookupAllowed: boolean): ActionRun => {
      const status: ActionStatus = a.kind === 'lookup'
        ? (lookupAllowed ? 'running' : 'skipped')
        : needsConfirm(a) ? 'awaiting' : 'running';
      return {
        id: `r${sessionRef.current}-${++runRef.current}`,
        action: a,
        status,
        detail: a.kind === 'lookup' && !lookupAllowed
          ? 'One lookup per question — answer from the results already returned.'
          : undefined,
      };
    };
    const runs: ActionRun[] = res.actions.map(a => makeRun(a, true));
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
        suggestions: res.suggestions?.length ? res.suggestions : undefined,
      };
      return next;
    });

    /* run the ungated actions in order; the last landing url wins the
       navigation (queued sends need it — a cold app only drains on open) */
    let lastUrl: string | undefined;
    const outcomes = new Map<string, ActionOutcome>();
    for (const run of runs) {
      if (run.status !== 'running') continue;
      const out = await executeAgentAction(run.action, { onGo, entities });
      if (out.url) lastUrl = out.url;
      outcomes.set(run.id, out);
      patchRun(run.id, { status: out.status, detail: out.detail, url: out.url });
    }

    /* report-back — the receipts go back to the model so it can say what
       actually landed (and why something failed) instead of only having
       promised it. Lookup rows ride the same call, so a lookup turn ends
       with an answer built from what it found. One level deep: a
       corrective send it proposes runs, but no third model call chains off
       that, and a follow-up may not request another lookup. Only fires
       when at least one action actually executed — an all-awaiting batch
       already said everything there is to say. */
    if (runs.length && outcomes.size) {
      const acted = runs.map(r => {
        const o = outcomes.get(r.id);
        const st = r.status === 'awaiting' ? 'awaiting approval' : (o?.status ?? 'skipped');
        const detail = o?.detail ? ` — ${o.detail}` : '';
        return `- ${describeAction(r.action)} → ${st}${detail}`;
      }).join('\n');
      const lookupBody = runs
        .filter(r => r.action.kind === 'lookup')
        .map(r => outcomes.get(r.id)?.data)
        .filter((d): d is string => !!d)
        .join('\n');
      const hasOther = runs.some(r => r.action.kind !== 'lookup');
      const reportText = lookupBody
        ? `[report-back] The actions you just proposed have run on the student's terrain. Receipts:\n${acted}\n\n` +
          `Results of the lookup you requested (already shown to the student as a receipt):\n${lookupBody}\n\n` +
          `Answer the student's question from these results${hasOther ? ', and report what landed, failed, or still awaits approval' : ''}. ` +
          `Propose send/open actions only when the results clearly call for them; do NOT request another lookup.`
        : `[report-back] The actions you just proposed have run on the student's terrain. Receipts:\n${acted}\n` +
          `Reply with a short outcome report — what landed, what failed and why, what still awaits the student's approval (1-3 sentences, no preamble). ` +
          `Propose further actions ONLY to correct a failure; nothing else.`;
      const reportHistory: AiChatTurn[] = [
        ...history,
        { role: 'user', text: q },
        {
          role: 'assistant',
          text: (res.message || '') + `\n[iterra actions: ${runs.map(r => `${describeAction(r.action)} → ${r.status === 'awaiting' ? 'awaiting' : (outcomes.get(r.id)?.status ?? r.status)}`).join('; ')}]`,
        },
      ];
      const reportId = `m${sessionRef.current}-${++idRef.current}`;
      setMessages(prev => [...prev, { id: reportId, role: 'assistant', text: '', pending: true }]);
      const rep = await agentChat(reportText, { context, history: reportHistory });
      if (rep.error || !rep.message?.trim()) {
        if (lookupBody) {
          /* the search itself worked — show its rows rather than drop the
             whole turn on a follow-up outage */
          setMessages(prev => prev.map(m => m.id === reportId
            ? {
                ...m,
                pending: false,
                text: `I couldn’t reach the AI to summarize, but here is what the lookup found:\n\n${lookupBody}`,
              }
            : m));
        } else {
          setMessages(prev => prev.filter(m => m.id !== reportId));
        }
      } else {
        const repRuns: ActionRun[] = (rep.actions || []).map(a => makeRun(a, false));
        if (repRuns.length) { setDocked(true); setShowRuns(true); }
        setMessages(prev => {
          const next = [...prev];
          next[next.length - 1] = {
            id: reportId,
            role: 'assistant',
            text: rep.message || '',
            provider: rep.provider,
            actions: repRuns.length ? repRuns : undefined,
            suggestions: rep.suggestions?.length ? rep.suggestions : undefined,
          };
          return next;
        });
        for (const run of repRuns) {
          if (run.status !== 'running') continue;
          const out = await executeAgentAction(run.action, { onGo, entities });
          if (out.url) lastUrl = out.url;
          patchRun(run.id, { status: out.status, detail: out.detail, url: out.url });
        }
      }
    }
    sendingRef.current = false;
    setBusy(false);
    /* same beat as runAction — let the last receipt land before the
       navigation unmounts the card (send.delivered may already have
       navigated for direct sends; this converges queued ones) */
    if (lastUrl && onGo) {
      const url = lastUrl;
      window.setTimeout(() => onGo(url), 450);
    }
  };

  /* the header trigger — portaled into the workspace chrome's ask slot,
     so the assistant lives in the top bar like Search and Tools */
  const trigger = slot ? createPortal(
    <button
      type="button"
      data-ask-iterra
      onClick={() => setOpen(v => !v)}
      aria-expanded={open}
      aria-label="Ask iterra"
      title="Ask iterra — chat with the terrain, or ask it to file, plan & schedule"
      className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
        open
          ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
          : 'border-[var(--color-line)] bg-[var(--color-paper)]/70 text-[var(--color-mute)] hover:border-[var(--color-accent)] hover:text-[var(--color-ink)]'
      }`}
    >
      <span className="relative inline-flex">
        <Sparkles className={`h-3.5 w-3.5 ${busy ? 'animate-pulse' : ''} text-[var(--color-accent)]`} aria-hidden="true" />
        {busy && (
          <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full border border-[var(--color-paper)] bg-[var(--color-accent)] live-dot" />
        )}
      </span>
      <span className="hidden md:inline">Ask iterra</span>
      {busy && (
        <span className="hidden font-mono text-[10px] tabular-nums text-[var(--color-accent)] lg:inline">
          {elapsed}s
        </span>
      )}
      {!busy && awaitCount > 0 && (
        <span
          className="rounded-[3px] bg-[var(--color-warn-soft)] px-1 font-mono text-[10px] font-semibold text-[var(--color-warn)]"
          title={`${awaitCount} action${awaitCount === 1 ? '' : 's'} waiting for approval`}
        >
          {awaitCount}
        </span>
      )}
    </button>,
    slot,
  ) : null;

  return (
    <>
      {trigger}

      {/* iterra's own cursor — a live marker naming the action being
          performed right now, parked top-center clear of the panel */}
      {activeRun && (
        <div
          className="pointer-events-none fixed left-1/2 top-14 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--color-line-2)] bg-[var(--color-sheet)] py-1.5 pl-2 pr-3 shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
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

      {/* mounted once at shell level — the panel/sidebar survives route
          changes, so queued sends can navigate without killing the chat.
          Undocked it hangs off the header button; docked it is a sidebar. */}
      {open && (
      <section
        ref={sectionRef}
        data-ask-iterra
        aria-label="Ask iterra"
        className={`fixed z-40 flex flex-col rounded-[8px] border border-[var(--color-line-2)] bg-[var(--color-sheet)] ${
          docked
            ? 'inset-y-3 right-3 w-[min(400px,92vw)] shadow-[0_8px_30px_rgba(0,0,0,0.18)]'
            : 'anim-pop right-3 top-[3.75rem] max-h-[calc(100vh-5rem)] w-[min(420px,calc(100vw-1.5rem))] shadow-[0_12px_40px_rgba(0,0,0,0.22)]'
        } ${activeRun ? 'ask-live' : ''}`}
      >
      <div className="flex items-center gap-2 border-b border-[var(--color-line)] px-3 py-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-[var(--color-line)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="text-[12.5px] font-semibold text-[var(--color-ink)]">Ask iterra</span>
        <span className="min-w-0 flex-1 truncate text-[10.5px] text-[var(--color-mute)]">
          {busy
            ? `working · ${elapsed}s`
            : awaitCount > 0
              ? `${awaitCount} awaiting your approval`
              : ''}
        </span>
        <button
          type="button"
          onClick={() => setDocked(v => !v)}
          aria-label={docked ? 'Return chat to the popover' : 'Dock chat as a sidebar'}
          title={docked ? 'Back to popover' : 'Dock as sidebar'}
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-[var(--color-faint)] hover:bg-[var(--color-paper)]/60 hover:text-[var(--color-ink)]"
        >
          {docked ? <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" /> : <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close Ask iterra"
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-[var(--color-faint)] hover:bg-[var(--color-paper)]/60 hover:text-[var(--color-ink)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-4 py-3">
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
              {view?.object && (
                <button
                  type="button"
                  onClick={() => void send(`Tell me about “${view.object!.title}” and what I should do with it next.`)}
                  className="rounded-[5px] border border-[var(--color-accent)]/50 bg-[var(--color-accent-soft)]/60 px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-accent)] hover:border-[var(--color-accent)] cursor-pointer"
                >
                  About “{view.object.title.length > 28 ? `${view.object.title.slice(0, 28)}…` : view.object.title}”
                </button>
              )}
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
            <div ref={scrollRef} role="log" aria-live="polite" aria-label="Ask iterra messages" className="mb-3 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {messages.map((m, i) => (
                <div
                  key={m.id}
                  className={m.role === 'user'
                    ? 'anim-rise ml-8 rounded-[6px] bg-[var(--color-accent-soft)] px-3 py-2 text-[12.5px] text-[var(--color-ink)]'
                    : m.retry
                      ? 'anim-pop mr-4 rounded-[6px] border border-[var(--color-bad)]/40 bg-[var(--color-bad-soft)]/60 px-3 py-2 text-[12.5px] text-[var(--color-bad)] whitespace-pre-wrap'
                      : 'anim-pop mr-4 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-paper)]/60 px-3 py-2 text-[12.5px] text-[var(--color-ink)] whitespace-pre-wrap'}
                >
                  {m.pending ? (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px]" aria-label="Thinking">
                      <span className="live-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
                      <span className="ask-think">{THINKING[thinkIdx]}</span>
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
                        {m.retry && i === messages.length - 1 && !busy && (
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() => void send(m.retry!, m.id)}
                              className="rounded-[5px] border border-[var(--color-line)] bg-[var(--color-sheet)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] cursor-pointer"
                            >
                              Try again
                            </button>
                          </div>
                        )}
                        {/* next-step chips — only the newest reply offers
                            them; tapping one sends it verbatim */}
                        {i === messages.length - 1 && m.suggestions && m.suggestions.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {m.suggestions.map(s => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => void send(s)}
                                className="rounded-full border border-[var(--color-line)] bg-[var(--color-sheet)] px-2.5 py-1 text-[11px] text-[var(--color-mute)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] cursor-pointer"
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        )}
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
              placeholder={view?.object
                ? `Ask about “${view.object.title.length > 32 ? `${view.object.title.slice(0, 32)}…` : view.object.title}” — or tell iterra what to do…`
                : view?.place
                  ? `Ask about ${view.place.label} — or tell iterra what to do…`
                  : 'Ask — or ask it to do something: “file my essay”, “plan tomorrow”, “start a focus timer”…'}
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
      </section>
      )}
    </>
  );
}
