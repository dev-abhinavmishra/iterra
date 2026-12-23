/* The agent client — /api/agent answers with {message, actions[]}; this
   module owns the action vocabulary, re-validates every proposed action
   against the intake catalogue (the server validates too — a hallucinated
   verb dies at whichever gate sees it first), and executes through the
   hub's send bus + the shell's router. Actions are additive help: the
   whole app works without them, and nothing runs that the student didn't
   ask for — destructive ones wait for an explicit approve. */

import { sendTo, type SendResult } from './hub';
import { readByok } from './ai';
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

export type AgentAction = AgentSendAction | AgentOpenAction;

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
  timer: ['timer.start', 'timer.control'],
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
  const verb = a.action.split('.').pop() || a.action;
  return `${verb} → ${placeLabel(a.to)}`;
}

/* ── execution ─────────────────────────────────────────────────────────── */

export interface AgentRunOpts {
  onGo?: (url: string) => void;
}

/** Run one action. Sends go through iterra.send (durable intake — a cold
    app queues and drains on next open); opens go through the shell router.
    Resolves with the outcome; never throws — a dead hub or handler is a
    'failed' receipt, not a crash. */
export async function executeAgentAction(a: AgentAction, opts: AgentRunOpts = {}): Promise<ActionOutcome> {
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

const UNREACHABLE = 'The AI service isn’t reachable right now — check your connection and try again.';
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
      /* the server fails over between providers, each capped at 75s — a
         client-side ceiling keeps a total outage from spinning forever */
      signal: AbortSignal.timeout(110_000),
      body: JSON.stringify({
        userMessage: msg.slice(0, 20000),
        context: (opts.context || '').slice(0, 50000),
        history: (opts.history || []).slice(-40).map(h => ({ role: h.role, text: h.text.slice(0, 20000) })),
        byok: readByok() ?? undefined,
      }),
    });
    const data = await responseJson(res);
    if (!res.ok) {
      return { message: '', actions: [], error: typeof data.error === 'string' ? data.error : `AI request failed (${res.status})` };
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
        ? 'Iterra took too long to answer — the AI providers are slow right now. Try again in a moment.'
        : UNREACHABLE,
    };
  }
};
