/* The agent client — /api/agent answers with {message, actions[]}; this
   module owns the action vocabulary, re-validates every proposed action
   against the intake catalogue (the server validates too — a hallucinated
   verb dies at whichever gate sees it first), and executes through the
   hub's send bus + the shell's router. Actions are additive help: the
   whole app works without them, and nothing runs that the student didn't
   ask for — destructive ones wait for an explicit approve. */

import { sendTo, type SendResult, type StoreEntity } from './hub';
import {
  readByok,
  friendlyAiError,
  AI_TIMEOUT_MS,
  AI_TIMEOUT_MESSAGE,
  AI_UNREACHABLE_MESSAGE,
} from './ai';
import type { AiChatTurn } from './ai';

/* ── action shapes ─────────────────────────────────────────────────────── */

export interface AgentSendAction {
  kind: 'send';
  to: string;
  action: string;
  entity?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  label?: string;
  /** the model's own "this is hard to undo" flag — the client ALSO forces
      confirm on a small denylist below, so a forgotten flag can't slip a
      destructive intake through */
  confirm?: boolean;
}

export interface AgentOpenAction {
  kind: 'open';
  url: string;
  label?: string;
}

/** Search the FULL canonical store — the digest caps at 120 newest rows, so
    older or quieter records hide from the model until it asks for them. */
export interface AgentLookupAction {
  kind: 'lookup';
  query: string;
  app?: string;
  type?: string;
  course?: string;
  limit?: number;
  label?: string;
}

export type AgentAction = AgentSendAction | AgentOpenAction | AgentLookupAction;

export interface AgentChatResult {
  message: string;
  actions: AgentAction[];
  /** tappable next-step prompts the model offered — rendered as chips */
  suggestions?: string[];
  provider?: string;
  error?: string;
}

/* place → intake actions it answers. Mirrors SEND_ACTIONS in api/agent.ts —
   keep the two catalogues identical (the server drops unknowns first; this
   is the second gate before anything reaches a live adapter). */
const SEND_ACTIONS: Record<string, readonly string[]> = {
  syllabus: ['course.file', 'commitment.file', 'commitment.update', 'block.plan', 'block.move', 'block.done', 'block.defer', 'commitment.done', 'commitment.drop', 'study-plan.request'],
  timer: ['timer.start', 'timer.control', 'timer.log'],
  boxed: ['task.add', 'task.remove', 'task.promote', 'task.schedule', 'task.done'],
  rhythm: ['routine.plan', 'routine.check', 'routine.uncheck', 'routine.archive', 'routine.resume', 'routine.update', 'log.activity'],
  flashcards: ['cards.create', 'problem.retest', 'deck.delete'],
  margin: ['note.create', 'note.append'],
  ink: ['note.create', 'note.append'],
  proof: ['step.append', 'problem.create'],
  gradestack: ['weights.import', 'test.create', 'grade.enter'],
};

const MAX_ACTIONS = 16;
const MAX_PAYLOAD_CHARS = 16000;
const MAX_LABEL = 140;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

const capStr = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;

const ENTITY_FIELDS = ['title', 'sub', 'course', 'courseId', 'topic', 'url', 'lang'] as const;

function sanitizeEntity(raw: unknown): Record<string, unknown> | undefined {
  if (!isPlainObject(raw)) return undefined;
  /* the hub's validateEntity requires app ([a-z]+) + type + id — an
     entity missing any fails the whole send, so drop it, not the action */
  const app = capStr(raw.app, 40);
  const type = capStr(raw.type, 60);
  const id = capStr(raw.id, 200);
  if (!app || !/^[a-z]+$/.test(app) || !type || !id) return undefined;
  const out: Record<string, unknown> = { app, type, id };
  for (const k of ENTITY_FIELDS) {
    const v = capStr(raw[k], 300);
    if (v !== undefined) out[k] = v;
  }
  /* `key` is rebuilt by the hub from app:type:id — forwarding a forged one
     could point a send at the wrong canonical row */
  if (raw.data !== undefined) {
    try {
      const j = JSON.stringify(raw.data);
      if (typeof j === 'string' && j.length <= 65536) out.data = raw.data;
    } catch { /* unserializable data drops, not fatal */ }
  }
  return Object.keys(out).length ? out : undefined;
}

function sanitizePayload(raw: unknown): Record<string, unknown> | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (!isPlainObject(raw)) return undefined;
  try {
    const j = JSON.stringify(raw);
    if (typeof j !== 'string' || j.length > MAX_PAYLOAD_CHARS) return undefined;
  } catch {
    return undefined;
  }
  return raw;
}

/* internal routes only — same rule as the server: /apps/<place>/… deep
   links and '#/…' hash routes. Anything else is dropped. */
export function sanitizeOpenUrl(raw: unknown): string | undefined {
  const u = capStr(raw, 500);
  if (!u) return undefined;
  if (/^\/apps\/[a-z]+(?:[/?#]|$)/.test(u)) return u;
  if (/^#\/(?:p\/|c\/|today|courses|library|settings|welcome)?[^\s]*$/.test(u)) return u;
  return undefined;
}

export function sanitizeAgentActions(raw: unknown): AgentAction[] {
  if (!Array.isArray(raw)) return [];
  const out: AgentAction[] = [];
  for (const item of raw) {
    if (out.length >= MAX_ACTIONS) break;
    if (!isPlainObject(item)) continue;
    const label = capStr(item.label, MAX_LABEL);

    if (item.kind === 'send') {
      const to = capStr(item.to, 24);
      const action = capStr(item.action, 60);
      if (!to || !action || !SEND_ACTIONS[to]?.includes(action)) continue;
      const a: AgentSendAction = { kind: 'send', to, action };
      const entity = sanitizeEntity(item.entity);
      if (entity) a.entity = entity;
      const payload = sanitizePayload(item.payload);
      if (payload) a.payload = payload;
      if (label) a.label = label;
      if (item.confirm === true) a.confirm = true;
      out.push(a);
      continue;
    }

    if (item.kind === 'lookup') {
      const query = capStr(item.query, 120);
      if (!query) continue;
      const a: AgentLookupAction = { kind: 'lookup', query };
      /* unknown app filters drop, not the whole lookup — the search still
         runs across the terrain */
      const app = capStr(item.app, 24);
      if (app && SEND_ACTIONS[app]) a.app = app;
      const type = capStr(item.type, 40)?.toLowerCase();
      if (type && /^[a-z][a-z0-9_-]*$/.test(type)) a.type = type;
      const course = capStr(item.course, 24);
      if (course) a.course = course;
      if (typeof item.limit === 'number' && Number.isFinite(item.limit)) {
        a.limit = Math.min(20, Math.max(1, Math.floor(item.limit)));
      }
      if (label) a.label = label;
      out.push(a);
      continue;
    }

    if (item.kind === 'open') {
      const url = sanitizeOpenUrl(item.url);
      if (!url) continue;
      const a: AgentOpenAction = { kind: 'open', url };
      if (label) a.label = label;
      out.push(a);
    }
  }
  return out;
}

/* follow-up chips — same caps as the server; a suggestion is just a
   prefilled prompt, so the worst a bad one does is waste a send */
export function sanitizeSuggestions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (out.length >= 4) break;
    const s = capStr(item, 90)?.replace(/\s+/g, ' ');
    if (s) out.push(s);
  }
  return out;
}

/* ── confirm gate ──────────────────────────────────────────────────────── */

/* Hard-to-undo intakes wait for an explicit approve even when the model
   forgets to flag them. Everything else — filing, booking, drafting,
   starting, checking in — runs immediately: it's additive work the student
   asked for, and every intake is itself idempotent or honest about misses. */
const FORCED_CONFIRM = new Set([
  'syllabus:commitment.drop',
  'syllabus:commitment.done',
  'syllabus:block.done',
  'boxed:task.remove',
  'boxed:task.done',
  'gradestack:grade.enter',
  'flashcards:deck.delete',
]);

export function needsConfirm(a: AgentAction): boolean {
  if (a.kind !== 'send') return false;
  if (a.confirm === true) return true;
  if (FORCED_CONFIRM.has(`${a.to}:${a.action}`)) return true;
  /* steering a live session: pausing/resuming/adding minutes is benign,
     finishing ends it — only 'finish' (or an op we don't recognise)
     gates on the student */
  if (a.to === 'timer' && a.action === 'timer.control') {
    const op = a.payload?.op;
    return op !== 'pause' && op !== 'resume' && op !== 'extend';
  }
  return false;
}

/* ── receipts ──────────────────────────────────────────────────────────── */

export type ActionStatus = 'awaiting' | 'running' | 'done' | 'queued' | 'failed' | 'skipped';

export interface ActionOutcome {
  status: ActionStatus;
  /** the handler's own words when it reported back (toast), else a
      generated line — receipts never claim more than the bus delivered */
  detail?: string;
  /** where the work landed, when the handler said — rendered as a link */
  url?: string;
  /** lookup rows fed back to the model on the follow-up call (not persisted) */
  data?: string;
}

const PLACE_LABELS: Record<string, string> = {
  syllabus: 'Planning', timer: 'Timer', boxed: 'Daily Board', rhythm: 'Attendance',
  flashcards: 'Flashcards', margin: 'Study Materials', ink: 'Notes',
  proof: 'Calculations', gradestack: 'Assessments',
};

export function placeLabel(to: string): string {
  return PLACE_LABELS[to] || to;
}

/** One-line description of what an action will do — shown on the confirm
    card and as the receipt's fallback text. */
export function describeAction(a: AgentAction): string {
  if (a.label?.trim()) return a.label.trim();
  if (a.kind === 'open') {
    const m = a.url.match(/^#\/p\/([a-z]+)/) || a.url.match(/^\/apps\/([a-z]+)/);
    return m ? `Open ${placeLabel(m[1])}` : 'Open a place';
  }
  if (a.kind === 'lookup') {
    const q = a.query.length > 40 ? `${a.query.slice(0, 40)}…` : a.query;
    return `Search “${q}”`;
  }
  const verb = a.action.split('.').pop() || a.action;
  return `${verb} → ${placeLabel(a.to)}`;
}

const LOOKUP_STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'on', 'in', 'to', 'for', 'with', 'about',
  'is', 'are', 'was', 'were', 'be', 'i', 'my', 'me', 'we', 'you', 'it',
  'this', 'that', 'these', 'those', 'what', 'which', 'who', 'when', 'where',
  'how', 'did', 'do', 'does', 'have', 'has', 'had', 'find', 'show', 'list',
  'give', 'tell',
]);

/* singular/plural folding so a keyword like "notes" or "decks" still hits
   a row whose type is "note"/"deck" with no plural in its title or facts */
function lookupVariants(term: string): string[] {
  const out = [term];
  if (term.length > 3 && term.endsWith('s') && !term.endsWith('ss')) {
    out.push(term.endsWith('ies') ? `${term.slice(0, -3)}y` : term.slice(0, -1));
  }
  return out;
}

/* ── lookup — the agent's own search over the full canonical store ───────
   Every term must hit somewhere in the row (title, type, place, sub,
   course, topic, id/key, excerpt, or scalar data facts such as data.type);
   title hits weigh more and the newest row breaks ties. Terms strip
   punctuation and fold simple plurals, so the prompt's own keyword
   examples ("photosynthesis notes", "organic chemistry deck") find rows
   whose titles do not contain the type word. Filters are exact on
   app/type and a loose code match on course/courseId. */
export function lookupEntities(
  entities: StoreEntity[],
  a: Pick<AgentLookupAction, 'query' | 'app' | 'type' | 'course' | 'limit'>,
): StoreEntity[] {
  /* filler words drop unless the query is nothing but filler — the model
     sometimes sends a sentence ("show my lab report") instead of keywords */
  const norm = a.query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const rawTerms = norm.split(/\s+/).filter(Boolean).slice(0, 12);
  const useful = rawTerms.filter(t => !LOOKUP_STOPWORDS.has(t));
  const terms = (useful.length ? useful : rawTerms).slice(0, 8);
  if (!terms.length) return [];
  const variants = terms.map(lookupVariants);
  const limit = typeof a.limit === 'number' && Number.isFinite(a.limit)
    ? Math.min(20, Math.max(1, Math.floor(a.limit)))
    : 8;
  const wantApp = a.app?.toLowerCase();
  const wantType = a.type?.toLowerCase();
  const wantCourse = a.course?.toLowerCase();
  const phrase = terms.length > 1 ? terms.join(' ') : '';
  const scored: { e: StoreEntity; score: number }[] = [];
  for (const e of entities || []) {
    if (!e || !e.title || !e.type) continue;
    if (wantApp && e.app !== wantApp) continue;
    if (wantType && e.type.toLowerCase() !== wantType) continue;
    if (wantCourse) {
      const codes = [e.course, e.courseId, (e.data as any)?.course, (e.data as any)?.courseId]
        .filter((v): v is string => typeof v === 'string' && !!v)
        .map(v => v.toLowerCase());
      if (!codes.some(c => c === wantCourse || c.includes(wantCourse))) continue;
    }
    const data = (e.data && typeof e.data === 'object' ? e.data : {}) as Record<string, unknown>;
    const title = e.title.toLowerCase();
    const excerpt = typeof data.excerpt === 'string' ? data.excerpt.toLowerCase() : '';
    const tags = Array.isArray(data.tags) ? data.tags.filter((t): t is string => typeof t === 'string').join(' ') : '';
    const rest = [
      e.sub, e.course, e.topic, e.id, e.type, placeLabel(e.app),
      typeof data.course === 'string' ? data.course : '',
      typeof data.type === 'string' ? data.type : '',
      typeof data.kind === 'string' ? data.kind : '',
      tags, entityFacts(data), excerpt,
    ]
      .filter((v): v is string => typeof v === 'string' && !!v)
      .join(' ')
      .toLowerCase();
    let score = 0;
    let all = true;
    for (let i = 0; i < terms.length; i++) {
      const vs = variants[i];
      const inTitle = vs.some(v => title.includes(v));
      const inRest = vs.some(v => rest.includes(v));
      if (!inTitle && !inRest) { all = false; break; }
      score += inTitle ? 3 : 1;
    }
    if (!all) continue;
    if (phrase && title.includes(phrase)) score += 5;
    scored.push({ e, score });
  }
  return scored
    .sort((x, y) => y.score - x.score || (y.e.updatedAt || 0) - (x.e.updatedAt || 0))
    .slice(0, limit)
    .map(s => s.e);
}

/* scalar facts from an entity's data blob — due dates, statuses, grades,
   planned slots. Without these the model sees titles but not WHEN anything
   is due, which is most of what a study companion is asked. Capped hard:
   the digest is context, not a database dump. Shared by the digest rows
   (Ask.tsx) and lookup rows so a hidden record found by lookup carries the
   same facts as a row already in the digest. */
const FACT_SKIP = new Set(['id', 'key', 'app', 'type', 'materialRef', 'commitmentId', 'courseId', 'taskId', 'blockId', 'routineId', 'origin', 'createdAt', 'updatedAt', 'completedAt', 'lastWorkedAt', 'url', 'excerpt']);
export function entityFacts(data: unknown): string {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return '';
  const parts: string[] = [];
  for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
    if (parts.length >= 6 || FACT_SKIP.has(k)) continue;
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
}

/** One compact row for the model's lookup results — the same fields digest
    rows carry so ids and urls can be reused verbatim in follow-up actions. */
export function formatLookupRow(e: StoreEntity): string {
  const ex = (e.data as any)?.excerpt;
  const place = PLACE_LABELS[e.app] || e.app;
  return `- [${place}] ${e.type}: ${e.title}` +
    `${e.sub ? ` — ${e.sub}` : ''}` +
    `${e.course ? ` · course ${e.course}` : ''}` +
    `${e.topic ? ` · topic ${e.topic}` : ''}` +
    `${e.id ? ` · id=${e.id}` : ''}` +
    `${e.key ? ` · key=${e.key}` : ''}` +
    `${entityFacts(e.data)}` +
    `${typeof ex === 'string' && ex.trim() ? ` — “${ex.trim().slice(0, 200)}”` : ''}` +
    `${e.url ? ` · ${e.url}` : ''}`;
}

/* ── execution ─────────────────────────────────────────────────────────── */

export interface AgentRunOpts {
  onGo?: (url: string) => void;
  /** every canonical row the shell holds — what a lookup action searches */
  entities?: StoreEntity[];
}

/** Run one action. Sends go through iterra.send (durable intake — a cold
    app queues and drains on next open); opens go through the shell router.
    Resolves with the outcome; never throws — a dead hub or handler is a
    'failed' receipt, not a crash. */
export async function executeAgentAction(a: AgentAction, opts: AgentRunOpts = {}): Promise<ActionOutcome> {
  if (a.kind === 'lookup') {
    if (!opts.entities) return { status: 'failed', detail: 'Search is not available here.' };
    const hits = lookupEntities(opts.entities, a);
    if (!hits.length) {
      return { status: 'done', detail: `No matches for “${a.query}”.`, data: `No records matched “${a.query}”.` };
    }
    const names = hits.slice(0, 3).map(h => h.title || h.id).join(', ');
    return {
      status: 'done',
      detail: `${hits.length} match${hits.length === 1 ? '' : 'es'}: ${names}${hits.length > 3 ? ', …' : ''}`,
      data: hits.map(formatLookupRow).join('\n'),
    };
  }

  if (a.kind === 'open') {
    const url = sanitizeOpenUrl(a.url);
    if (!url) return { status: 'failed', detail: 'That destination isn’t inside the terrain.' };
    opts.onGo?.(url);
    return { status: 'done', detail: 'Opened', url };
  }

  const r: SendResult = await sendTo({
    to: a.to,
    action: a.action,
    entity: a.entity as never,
    payload: a.payload,
  });
  if (!r.ok) {
    return { status: 'failed', detail: r.error || 'The terrain bus refused it.' };
  }
  if (r.delivered === 'queued') {
    return {
      status: 'queued',
      detail: `Queued for ${placeLabel(a.to)} — it lands next time you open it`,
      url: r.url || undefined,
    };
  }
  /* direct delivery: the toast is the handler's honest report — it says
     "stamped done" on success AND "that slip no longer exists" on a miss,
     so echoing it beats guessing at a status word */
  return {
    status: 'done',
    detail: r.toast || `Sent to ${placeLabel(a.to)}`,
    url: r.url || undefined,
  };
}

/* ── the chat call ─────────────────────────────────────────────────────── */

const responseJson = async (res: Response): Promise<Record<string, unknown>> => {
  const data: unknown = await res.json().catch(() => ({}));
  return data && typeof data === 'object' ? data as Record<string, unknown> : {};
};

/** Agent chat (/api/agent) — same transport contract as aiChat but the
    reply carries proposed actions the caller validates and gates. */
export const agentChat = async (
  userMessage: string,
  opts: { context?: string; history?: AiChatTurn[] } = {},
): Promise<AgentChatResult> => {
  const msg = (userMessage || '').trim();
  if (!msg) return { message: '', actions: [], error: 'Say something first.' };
  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      body: JSON.stringify({
        userMessage: msg.slice(0, 20000),
        context: (opts.context || '').slice(0, 50000),
        history: (opts.history || []).slice(-40).map(h => ({ role: h.role, text: h.text.slice(0, 20000) })),
        byok: readByok() ?? undefined,
      }),
    });
    const data = await responseJson(res);
    if (!res.ok) {
      return { message: '', actions: [], error: friendlyAiError(data.error, 'The AI service could not answer just now. Try again in a moment.') };
    }
    const message = typeof data.message === 'string' && data.message.trim()
      ? data.message.trim()
      : "I couldn't generate a response.";
    return {
      message,
      actions: sanitizeAgentActions(data.actions),
      suggestions: sanitizeSuggestions(data.suggestions),
      provider: typeof data.provider === 'string' ? data.provider : undefined,
    };
  } catch (e) {
    return {
      message: '',
      actions: [],
      error: e instanceof DOMException && e.name === 'TimeoutError'
        ? AI_TIMEOUT_MESSAGE
        : AI_UNREACHABLE_MESSAGE,
    };
  }
};
