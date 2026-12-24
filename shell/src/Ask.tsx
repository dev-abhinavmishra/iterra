import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, ArrowUpRight, RotateCw, Loader2 } from 'lucide-react';
import type { AiChatTurn } from './ai';
import {
  agentChat,
  entityFacts,
  executeAgentAction,
  needsConfirm,
  describeAction,
  type AgentAction,
  type ActionOutcome,
  type ActionStatus,
} from './agent';
import type { Entity, StoreEntity, SharedField } from './hub';
import { PLACE_MAP } from './places';
import { Markdown } from './ui/Markdown';
import { ASK_OPEN_KEY, ASK_PROMPT_KEY } from './ask-bridge';
import { StepTrace, buildTrace, summarizeTrace, formatStepDuration, type AskStep, type TraceAction } from './ask-trace';
import { AskHeader, AskWelcome, AskComposer, ActionCard, clip } from './ask-parts';
import './ask.css';

/* ── Ask iterra ──────────────────────────────────────────────────────────
   The terrain's own assistant: one chat grounded in everything the mesh
   publishes — every entity index, canonical store row, and commons field.
   It answers questions AND proposes actions (file, plan, schedule, mark,
   open) that run through the hub's intake bus. Every assistant turn keeps
   a condensed step trace (workspace read → AI call → each action → the
   follow-up call) in a collapsible dropdown above its reply: open while
   the turn runs, folded to a one-line summary when it ends. Anything hard
   to undo waits for an explicit approve. The app works fully without it:
   actions are help, never a requirement. */

/* An action receipt — the trace types own its shape (ask-trace.tsx) */
type ActionRun = TraceAction;

/** What the student is looking at right now — the shell passes the active
    place, course context and the object in view so "this" in a question
    has a real referent. */
export interface AskView {
  place?: { id: string; label: string };
  course?: string;
  object?: AskViewObject;
}

export interface AskViewObject {
  app: string;
  type: string;
  id: string;
  title: string;
  course?: string;
  courseId?: string;
  url?: string;
  key?: string;
}

export interface AskViewInput {
  /** the active embedded place, or null while on a shell section */
  place?: { id: string; label: string } | null;
  section?: string;
  /** the route's course workspace code */
  course?: string;
  /** the header course picker selection */
  courseFilter?: string;
  /** the details panel is open and showing `resolved` */
  detailsOpen?: boolean;
  /** the shell's resolved workspace object (may be a selection from elsewhere) */
  resolved?: AskViewObject | null;
}

/** Decide Ask's Current view from where the student is. The details panel
    wins when it is open (it is on screen); otherwise the object counts
    only when it belongs to the place (same app), to the course workspace
    (a course or a record filed under that course), or to the course
    picker on Today/Courses. A selection made in another place, or the
    newest store row when nothing is selected, stays out — so its course
    cannot leak into the course context either. */
export function resolveAskView({
  place,
  section,
  course = '',
  courseFilter = '',
  detailsOpen = false,
  resolved,
}: AskViewInput): AskView {
  const view: AskView = {};
  const labels: Record<string, string> = {
    today: 'Today',
    courses: course ? `Course ${course}` : 'Courses',
    library: 'Library',
    settings: 'Settings',
  };
  if (place) view.place = place;
  else if (section && labels[section]) view.place = { id: section, label: labels[section] };

  const sameCourse = (o: { course?: string }, code: string) =>
    !!code && !!o.course && o.course.toLowerCase() === code.toLowerCase();
  let object: AskViewObject | null = null;
  if (resolved) {
    if (detailsOpen) object = resolved;
    else if (place) {
      if (resolved.app === place.id) object = resolved;
    } else if (course) {
      if (resolved.type === 'course' || sameCourse(resolved, course)) object = resolved;
    } else if ((section === 'today' || section === 'courses') && courseFilter) {
      if (resolved.type === 'course' || sameCourse(resolved, courseFilter)) object = resolved;
    }
  }

  const viewCourse = course || courseFilter || object?.course || '';
  if (viewCourse) view.course = viewCourse;
  if (object) {
    view.object = {
      app: object.app,
      type: object.type,
      id: object.id,
      title: object.title,
      course: object.course,
      courseId: object.courseId,
      url: object.url,
      key: object.key,
    };
  }
  return view;
}

interface AskMessage extends AiChatTurn {
  /* hydrated rows keep their stored numeric id; fresh ones get 'm<n>'
     strings so a restarted counter can never collide with a stored id */
  id: number | string;
  pending?: boolean;
  provider?: string;
  actions?: ActionRun[];
  /** condensed trace of this assistant message (workspace read, AI calls) */
  steps?: AskStep[];
  /** tappable next-step prompts — only the newest reply's are shown */
  suggestions?: string[];
  /** the question that failed — renders a Try again button and keeps the
      failure notice out of model history */
  retry?: string;
}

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
      push(`- selected ${o.type}: ${o.title} · [${place}]${o.id ? ` · id=${o.id}` : ''}${o.course ? ` · course ${o.course}` : ''}${o.key ? ` · key=${o.key}` : ''}${o.url ? ` · ${o.url}` : ''}`);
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
      facts: entityFacts(e.data),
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

/* statuses a stored receipt or step can come back as after a reload */
const SETTLED_STATUSES: ReadonlySet<string> = new Set(['awaiting', 'done', 'queued', 'failed', 'skipped']);

/* receipts are JSON-safe, so they ride the sessionStorage history too —
   a reload keeps "what iterra did" visible. 'running' can't survive a
   reload honestly (the send may or may not have landed), so it comes back
   as an interrupted failure; 'awaiting' stays approvable — nothing ran yet.
   A turn saved mid-flight (pending placeholder with running steps) comes
   back the same way, with a retry for the cut-off first call. */
function hydrateMessage(m: any, idx: number): AskMessage | null {
  if (!m || typeof m !== 'object') return null;
  if (m.role !== 'user' && m.role !== 'assistant') return null;
  const rawText = typeof m.text === 'string' ? m.text : '';
  const wasPending = m.role === 'assistant' && m.pending === true;
  const actions: ActionRun[] | undefined = Array.isArray(m.actions)
    ? m.actions
        .filter((r: any) => r && typeof r === 'object' && r.action && typeof r.action === 'object')
        .map((r: any, j: number) => ({
          id: typeof r.id === 'string' ? r.id : `h${idx}-${j}`,
          action: r.action as AgentAction,
          status: r.status === 'running' ? 'failed' : (r.status || 'done'),
          detail: r.status === 'running' ? 'Interrupted — check the place to confirm it landed.' : r.detail,
          url: typeof r.url === 'string' ? r.url : undefined,
          ms: typeof r.ms === 'number' && Number.isFinite(r.ms) ? r.ms : undefined,
        }))
        .filter((r: ActionRun) => SETTLED_STATUSES.has(r.status))
    : undefined;
  const steps: AskStep[] | undefined = Array.isArray(m.steps)
    ? m.steps
        .filter((s: any) => s && typeof s === 'object' && typeof s.label === 'string')
        .map((s: any, j: number) => ({
          id: typeof s.id === 'string' ? s.id : `hs${idx}-${j}`,
          kind: s.kind === 'context' || s.kind === 'report' ? s.kind : 'ask',
          label: s.label,
          detail: s.status === 'running' ? 'Interrupted — the page reloaded before this step finished.' : (typeof s.detail === 'string' ? s.detail : undefined),
          status: s.status === 'running' ? 'failed' : (s.status || 'done'),
          ms: typeof s.ms === 'number' && Number.isFinite(s.ms) ? s.ms : undefined,
        }))
        .filter((s: AskStep) => SETTLED_STATUSES.has(s.status))
    : undefined;
  if (!rawText.trim() && !steps?.length) return null;
  const text = rawText.trim()
    ? rawText
    : wasPending
      ? (steps?.some(s => s.kind === 'report')
        ? 'Interrupted — the page reloaded before the second AI call finished. Open the steps to see what ran.'
        : 'Interrupted — the page reloaded before the AI replied. Open the steps to see what ran.')
      : '';
  if (!text.trim()) return null;
  return {
    id: typeof m.id === 'number' || typeof m.id === 'string' ? m.id : -(idx + 1),
    role: m.role,
    text,
    provider: typeof m.provider === 'string' ? m.provider : undefined,
    actions: actions?.length ? actions : undefined,
    steps: steps?.length ? steps : undefined,
    suggestions: Array.isArray(m.suggestions)
      ? m.suggestions.filter((s: unknown) => typeof s === 'string' && s.trim()).slice(0, 4)
      : undefined,
    retry: typeof m.retry === 'string' && m.retry.trim() ? m.retry : undefined,
  };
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
      const out: AskMessage[] = [];
      parsed.forEach((raw, i) => {
        const msg = hydrateMessage(raw, i);
        if (!msg) return;
        /* a reply cut off by a reload keeps its question's text so Try
           again can resend it in place (the first call only — a cut-off
           follow-up call has no user bubble of its own to replace) */
        const prev = i > 0 ? parsed[i - 1] : null;
        const cutOff = msg.role === 'assistant' && !msg.retry
          && raw && typeof raw === 'object' && raw.role === 'assistant'
          && (raw.pending === true || !(typeof raw.text === 'string' && raw.text.trim()));
        if (cutOff && prev && prev.role === 'user' && typeof prev.text === 'string' && prev.text.trim()) {
          msg.retry = prev.text;
        }
        out.push(msg);
      });
      return out.slice(-ASK_HISTORY_MAX);
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  /* while iterra acts, the chat docks to a sidebar so the work stays in
     view; the student can dock/undock any time */
  const [docked, setDocked] = useState(false);
  /* per-message steps dropdown: undefined follows the default (open while
     that message has work in flight, folded otherwise); a click pins it
     open or shut for that message */
  const [stepsOpen, setStepsOpen] = useState<Record<string, boolean>>({});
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
  const stepRef = useRef(0);
  /* hard guard against a double-click landing two sends before `busy`
     re-renders (matters most for Try again, which would duplicate the turn) */
  const sendingRef = useRef(false);
  /* latest send for the prompt handoff — the listener and effects read
     this so a queued prompt always goes through the current render's send */
  const sendRef = useRef<(text: string, retryId?: string | number) => Promise<void>>(async () => {});
  /* fresh message ids carry a per-mount nonce — a stored 'm3' from an
     earlier visit can never collide with this session's 'm3' */
  const sessionRef = useRef(`s${Date.now().toString(36)}`);

  useEffect(() => {
    try {
      /* pending turns are saved too, with their running steps: a reload
         mid-call must not drop the trace — it comes back interrupted */
      const clean = messages
        .filter((m) => m.text.trim() || !!m.pending || !!m.steps?.length)
        .slice(-ASK_HISTORY_MAX)
        .map((m) => ({
          id: m.id, role: m.role, text: m.text.slice(0, 20000), provider: m.provider,
          pending: m.pending || undefined,
          actions: m.actions?.map(r => ({
            id: r.id, action: r.action, status: r.status, detail: r.detail, url: r.url, ms: r.ms,
          })),
          steps: m.steps?.map(s => ({
            id: s.id, kind: s.kind, label: s.label, detail: s.detail, status: s.status, ms: s.ms,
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

  /* Read one queued prompt and send it if the card is idle. Called from
     the mount flag, the iterra:ask-open listener (a prompt arriving while
     the card is already open) and the open/busy effect (a prompt arriving
     mid-turn stays queued in sessionStorage until the turn finishes).
     Removing the key before sending makes the handoff exactly-once. */
  const consumePrompt = () => {
    if (sendingRef.current) return;
    try {
      const p = sessionStorage.getItem(ASK_PROMPT_KEY);
      if (!p) return;
      sessionStorage.removeItem(ASK_PROMPT_KEY);
      void sendRef.current(p);
    } catch { /* storage unavailable */ }
  };

  /* the palette, Today's brief, the details panel and apps' iterra.ask()
     all open the card through the flag + iterra:ask-open event. The
     sessionStorage flag covers the case where the ping lands before this
     card exists — whichever arrives first opens the card once. */
  useEffect(() => {
    const consumeFlag = () => {
      try {
        if (sessionStorage.getItem(ASK_OPEN_KEY) === '1') {
          sessionStorage.removeItem(ASK_OPEN_KEY);
          setOpen(true);
          consumePrompt();
        }
      } catch { /* storage unavailable */ }
    };
    consumeFlag();
    const on = () => {
      try { sessionStorage.removeItem(ASK_OPEN_KEY); } catch { /* ignore */ }
      setOpen(true);
      consumePrompt();
    };
    window.addEventListener('iterra:ask-open', on);
    return () => window.removeEventListener('iterra:ask-open', on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  /* the run executing right now — drives the working bar, the top-center
     cursor chip, and the live status line */
  const activeRun = useMemo(
    () => messages.flatMap(m => m.actions || []).find(r => r.status === 'running'),
    [messages],
  );
  /* the step in flight right now — the working bar names it while busy */
  const liveStep = useMemo(() => {
    if (activeRun) return describeAction(activeRun.action);
    const last = messages[messages.length - 1];
    const runningStep = last?.steps?.find(s => s.status === 'running');
    if (runningStep) return runningStep.kind === 'ask' ? THINKING[thinkIdx] : runningStep.label;
    return '';
  }, [activeRun, messages, thinkIdx]);
  /* actions parked on an approval — surfaced as a badge on the header
     trigger so a closed popover still says "iterra needs you" */
  const awaitCount = useMemo(
    () => messages.reduce((n, m) => n + (m.actions || []).filter(r => r.status === 'awaiting').length, 0),
    [messages],
  );
  /* titled records the workspace read covers — shown in the head status */
  const recordCount = useMemo(() => (entities || []).filter(e => e?.title).length, [entities]);
  const pending = messages.length > 0
    && messages[messages.length - 1].role === 'assistant'
    && messages[messages.length - 1].pending === true;
  /* anything visibly in flight — a turn (an AI call) or an approved action
     Run; both drive the working bar, the elapsed clock and the trigger */
  const working = busy || !!activeRun;
  useEffect(() => {
    if (!working) { setElapsed(0); return; }
    const t0 = Date.now();
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, [working]);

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

  /* a prompt handed over while a turn was in flight waits in sessionStorage
     and fires as soon as the card is open and idle again */
  useEffect(() => {
    if (!open || busy) return;
    consumePrompt();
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
    const t0 = Date.now();
    const out = await executeAgentAction(run.action, { onGo, entities });
    patchRun(run.id, { status: out.status, detail: out.detail, url: out.url, ms: Date.now() - t0 });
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
    const nextStepId = () => `s${sessionRef.current}-${++stepRef.current}`;
    /* step 1 — the workspace read. Every turn starts its trace here so
       the student can see what context the answer was grounded on. */
    const records = (entities || []).filter(e => e?.title).length;
    const viewBits: string[] = [];
    if (view?.place) viewBits.push(view.place.label);
    if (view?.object) viewBits.push(`“${view.object.title.length > 32 ? `${view.object.title.slice(0, 32)}…` : view.object.title}”`);
    const ctxStep: AskStep = {
      id: nextStepId(),
      kind: 'context',
      label: 'Read your workspace',
      detail: `${records} record${records === 1 ? '' : 's'}${viewBits.length ? ` · ${viewBits.join(' · ')}` : ''} · ${Math.max(1, Math.round(context.length / 1000))}k chars`,
      status: 'done',
    };
    const askStep: AskStep = { id: nextStepId(), kind: 'ask', label: 'Asking the AI', status: 'running' };
    setMessages(prev => [
      ...(retryId !== undefined ? withoutFailedTurn(prev, retryId) : prev),
      { id: userId, role: 'user', text: q },
      { id: assistantId, role: 'assistant', text: '', pending: true, steps: [ctxStep, askStep] },
    ]);
    setInput('');
    setBusy(true);
    const askT0 = Date.now();
    const res = await agentChat(q, { context, history });
    const askMs = Date.now() - askT0;
    if (res.error) {
      sendingRef.current = false;
      setBusy(false);
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = {
          id: assistantId, role: 'assistant', text: res.error!, retry: q,
          steps: [ctxStep, { ...askStep, label: 'AI call failed', status: 'failed', detail: formatStepDuration(askMs), ms: askMs }],
        };
        return next;
      });
      return;
    }

    /* proposed actions become receipts: additive ones (and lookups) run
       immediately, confirm-gated ones wait for the student's approve/skip;
       a follow-up reply may not chain a second lookup */
    const makeRun = (a: AgentAction, lookupAllowed: boolean, skipDetail?: string): ActionRun => {
      const status: ActionStatus = a.kind === 'lookup'
        ? (lookupAllowed ? 'running' : 'skipped')
        : needsConfirm(a) ? 'awaiting' : 'running';
      return {
        id: `r${sessionRef.current}-${++runRef.current}`,
        action: a,
        status,
        detail: a.kind === 'lookup' && !lookupAllowed
          ? (skipDetail || 'One lookup per question — answer from the results already returned.')
          : undefined,
      };
    };
    const runs: ActionRun[] = res.actions.map(a => makeRun(a, true));
    const askDone: AskStep = {
      ...askStep,
      label: res.provider ? `Asked ${res.provider}` : 'Asked the AI',
      detail: `${formatStepDuration(askMs)} · ${runs.length ? `proposed ${runs.length} action${runs.length === 1 ? '' : 's'}` : 'answered directly'}`,
      status: 'done',
      ms: askMs,
    };
    /* the moment iterra starts acting, the chat becomes a sidebar so the
       work plays out in front of the student */
    if (runs.length) setDocked(true);
    setMessages(prev => {
      const next = [...prev];
      next[next.length - 1] = {
        id: assistantId,
        role: 'assistant',
        text: res.message || 'Done.',
        provider: res.provider,
        steps: [ctxStep, askDone],
        actions: runs.length ? runs : undefined,
        suggestions: res.suggestions?.length ? res.suggestions : undefined,
      };
      return next;
    });

    /* run the ungated actions in order; the last landing url wins the
       navigation (queued sends need it — a cold app only drains on open) */
    const runList = async (list: ActionRun[], outcomes?: Map<string, ActionOutcome>) => {
      let url: string | undefined;
      for (const run of list) {
        if (run.status !== 'running') continue;
        const runT0 = Date.now();
        const out = await executeAgentAction(run.action, { onGo, entities });
        if (out.url) url = out.url;
        outcomes?.set(run.id, out);
        patchRun(run.id, { status: out.status, detail: out.detail, url: out.url, ms: Date.now() - runT0 });
      }
      return url;
    };
    let lastUrl: string | undefined;
    const outcomes = new Map<string, ActionOutcome>();
    lastUrl = (await runList(runs, outcomes)) ?? lastUrl;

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
      const reportStep: AskStep = { id: nextStepId(), kind: 'report', label: 'Sending results back to the AI', status: 'running' };
      setMessages(prev => [...prev, { id: reportId, role: 'assistant', text: '', pending: true, steps: [reportStep] }]);
      const repT0 = Date.now();
      const rep = await agentChat(reportText, { context, history: reportHistory });
      const repMs = Date.now() - repT0;
      if (rep.error || !rep.message?.trim()) {
        /* the follow-up failed — keep the message and show why in the
           trace; a lookup already returned its rows, so show them too */
        const failedStep: AskStep = { ...reportStep, label: 'Second AI call failed', status: 'failed', detail: formatStepDuration(repMs), ms: repMs };
        setMessages(prev => prev.map(m => m.id === reportId
          ? {
              ...m,
              pending: false,
              text: lookupBody
                ? `I couldn’t reach the AI to summarize, but here is what the lookup found:\n\n${lookupBody}`
                : 'The second AI call failed. There is no written summary — open the steps in the earlier message to see what ran.',
              steps: [failedStep],
            }
          : m));
      } else {
        const skipLookupDetail = lookupBody
          ? 'One lookup per question — answer from the results already returned.'
          : 'One lookup per question — answer from the action receipts and the digest.';
        const repRuns: ActionRun[] = (rep.actions || []).map(a => makeRun(a, false, skipLookupDetail));
        if (repRuns.length) setDocked(true);
        const reportDone: AskStep = {
          ...reportStep,
          label: rep.provider ? `Asked ${rep.provider} again` : 'Asked the AI again',
          detail: `${formatStepDuration(repMs)} · ${repRuns.length ? `proposed ${repRuns.length} more action${repRuns.length === 1 ? '' : 's'}` : 'answered'}`,
          status: 'done',
          ms: repMs,
        };
        setMessages(prev => {
          const next = [...prev];
          next[next.length - 1] = {
            id: reportId,
            role: 'assistant',
            text: rep.message || '',
            provider: rep.provider,
            steps: [reportDone],
            actions: repRuns.length ? repRuns : undefined,
            suggestions: rep.suggestions?.length ? rep.suggestions : undefined,
          };
          return next;
        });
        lastUrl = (await runList(repRuns)) ?? lastUrl;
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
  sendRef.current = send;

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
      className={`ask-trigger ${open ? 'ask-trigger--open' : ''} ${working ? 'ask-trigger--working' : ''}`}
    >
      <span className="relative inline-flex">
        <Sparkles className={`h-3.5 w-3.5 ${working ? 'animate-pulse' : ''} text-[var(--color-accent)]`} aria-hidden="true" />
        {working && (
          <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full border border-[var(--color-paper)] bg-[var(--color-accent)] live-dot" />
        )}
      </span>
      <span className="hidden md:inline">Ask iterra</span>
      {working && (
        <span className="hidden font-mono text-[10px] tabular-nums text-[var(--color-accent)] lg:inline">
          {elapsed}s
        </span>
      )}
      {!working && awaitCount > 0 && (
        <span
          className="rounded-full bg-[var(--color-warn-soft)] px-1.5 font-mono text-[10px] font-semibold text-[var(--color-warn)]"
          title={`${awaitCount} action${awaitCount === 1 ? '' : 's'} waiting for approval`}
        >
          {awaitCount}
        </span>
      )}
    </button>,
    slot,
  ) : null;

  const lastMsg = messages[messages.length - 1];
  const lastSum = lastMsg && lastMsg.role === 'assistant'
    ? summarizeTrace(lastMsg.steps || [], lastMsg.actions || [])
    : null;
  const lastFailed = !working && !!lastSum?.failed;
  const viewWhere = view?.object
    ? `“${clip(view.object.title, 24)}”${view.place ? ` · ${view.place.label}` : ''}`
    : view?.place?.label || (view?.course ? `Course ${view.course}` : 'your workspace');
  /* the one line under the title: live status, pending approvals, a stop
     notice when the newest reply failed, or the grounding it reads from */
  const statusTone: 'live' | 'warn' | 'failed' | 'idle' = working
    ? 'live'
    : awaitCount > 0 ? 'warn' : lastFailed ? 'failed' : 'idle';
  const statusText = statusTone === 'live'
    ? `Working · ${elapsed}s`
    : statusTone === 'warn'
      ? `${awaitCount} action${awaitCount === 1 ? '' : 's'} waiting for your approval`
      : statusTone === 'failed'
        ? 'Stopped — the last turn did not finish'
        : `Grounded in ${viewWhere} · ${recordCount} record${recordCount === 1 ? '' : 's'}`;

  return (
    <>
      {trigger}

      {/* iterra's own cursor — a live marker naming the action being
          performed right now, parked top-center clear of the panel */}
      {activeRun && (
        <div
          className="ask-cursor"
          role="status"
          aria-label={`Iterra is ${describeAction(activeRun.action)}`}
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="ask-cursor-ping absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" />
            <span className="ask-cursor-dot relative inline-flex h-2 w-2 rounded-full" />
          </span>
          <Sparkles className="ask-cursor-glyph h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="max-w-[240px] truncate text-[11.5px] font-medium">
            Iterra → {describeAction(activeRun.action)}
          </span>
        </div>
      )}

      {/* mounted once at shell level — the panel/sidebar survives route
          changes, so queued sends can navigate without killing the chat.
          Undocked it floats off the header trigger; docked it is a sidebar. */}
      {open && (
        <section
          ref={sectionRef}
          data-ask-iterra
          aria-label="Ask iterra"
          className={`ask-shell fixed z-40 flex flex-col ${
            docked
              ? 'ask-shell--docked bottom-0 right-0 top-12 w-[min(430px,94vw)]'
              : 'ask-shell--pop right-3 top-[3.75rem] max-h-[calc(100vh-5rem)] w-[min(440px,calc(100vw-1.5rem))]'
          } ${working ? 'ask-shell--working' : ''} ${activeRun ? 'ask-live' : ''}`}
        >
          <AskHeader
            docked={docked}
            working={working}
            statusText={statusText}
            tone={statusTone}
            onToggleDock={() => setDocked(v => !v)}
            onClose={() => setOpen(false)}
          />

          <div className="ask-body flex min-h-0 flex-1 flex-col">
            {messages.length === 0 && (
              <AskWelcome view={view} onSend={text => void send(text)} />
            )}

          {messages.length > 0 && (
            <div ref={scrollRef} role="log" aria-live="polite" aria-label="Ask iterra messages" className="ask-scroll mb-2.5 min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 pt-3.5">
              {messages.map((m, i) => {
                const trace = m.role === 'assistant' ? buildTrace(m, THINKING[thinkIdx]) : [];
                const sum = summarizeTrace(m.steps || [], m.actions || []);
                const inFlight = !!m.pending || sum.running;
                const listId = `ask-steps-${m.id}`;
                const stepsExpanded = stepsOpen[m.id] ?? inFlight;
                const awaitingRuns = (m.actions || []).filter(r => r.status === 'awaiting');
                if (m.role === 'user') {
                  return (
                    <div key={m.id} className="flex justify-end">
                      <div className="ask-bubble ask-bubble--user anim-rise">{m.text}</div>
                    </div>
                  );
                }
                return (
                  <div key={m.id} className="ask-ai-row anim-pop">
                    <span aria-hidden="true" className="ask-ai-avatar"><Sparkles className="h-2.5 w-2.5" /></span>
                    <div className={`ask-bubble min-w-0 flex-1 ${m.retry ? 'ask-bubble--error' : 'ask-bubble--ai'}`}>
                      {trace.length > 0 && (
                        <StepTrace
                          trace={trace}
                          sum={sum}
                          inFlight={inFlight}
                          expanded={stepsExpanded}
                          listId={listId}
                          provider={m.provider}
                          onToggle={() => setStepsOpen(prev => ({ ...prev, [m.id]: !stepsExpanded }))}
                          onGo={onGo}
                        />
                      )}
                      {m.pending && trace.length === 0 && (
                        <span className="inline-flex items-center gap-1.5 text-[12.5px]" aria-label="Thinking">
                          <span className="live-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
                          <span className="ask-think">{THINKING[thinkIdx]}</span>
                        </span>
                      )}
                      {!m.pending && <Markdown value={m.text} />}
                      {awaitingRuns.length > 0 && (
                        <div className="mt-2 space-y-1.5 border-t border-[var(--color-line)] pt-2">
                          {awaitingRuns.map(run => (
                            <ActionCard
                              key={run.id}
                              run={run}
                              onApprove={() => approve(run)}
                              onSkip={() => skip(run)}
                            />
                          ))}
                        </div>
                      )}
                      {m.provider && trace.length === 0 && <div className="mt-2 border-t border-[var(--color-line)] pt-1.5 text-[10px] text-[var(--color-faint)]">Answered with {m.provider}</div>}
                      {m.retry && i === messages.length - 1 && !busy && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => void send(m.retry!, m.id)}
                            className="ask-retry-btn"
                          >
                            <RotateCw className="h-3 w-3" aria-hidden="true" /> Try again
                          </button>
                        </div>
                      )}
                      {/* next-step chips — only the newest reply offers
                          them; tapping one sends it verbatim */}
                      {i === messages.length - 1 && m.suggestions && m.suggestions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--color-line)] pt-2">
                          {m.suggestions.map(s => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => void send(s)}
                              className="ask-chip"
                            >
                              <span>{s}</span>
                              <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-60" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* live status — elapsed clock + the step in flight; the full
              trace opens in that reply's steps dropdown above */}
          {working && (
            <div className="ask-work mx-3.5 mb-2" role="status">
              <span aria-hidden="true" className="ask-sheen pointer-events-none absolute inset-0" />
              <Loader2 className="relative h-3.5 w-3.5 shrink-0 animate-spin text-[var(--color-accent)]" aria-hidden="true" />
              <span className="relative shrink-0 text-[11.5px] font-semibold text-[var(--color-ink)]">
                Iterra is working — {elapsed}s
              </span>
              {liveStep && (
                <span className="relative min-w-0 flex-1 truncate text-[11px] text-[var(--color-mute)]" title={liveStep}>
                  {liveStep}
                </span>
              )}
            </div>
          )}

          <AskComposer
            input={input}
            onInput={setInput}
            inputRef={inputRef}
            busy={busy}
            placeholder={view?.object
              ? `Ask about “${clip(view.object.title, 32)}” — or tell iterra what to do…`
              : view?.place
                ? `Ask about ${view.place.label} — or tell iterra what to do…`
                : 'Ask — or ask it to do something: “file my essay”, “plan tomorrow”, “start a focus timer”…'}
            showClear={messages.length > 0}
            onSend={() => void send(input)}
            onClear={() => { setMessages([]); setStepsOpen({}); }}
          />
          </div>
        </section>
      )}
    </>
  );
}
