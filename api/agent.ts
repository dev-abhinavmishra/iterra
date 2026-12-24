import { chatCompletion, ChatMessage } from './_providers';
import { reserveLimit } from './_usage';
import { readJsonBody } from './_http';

/* The terrain's agent endpoint — /api/chat answers questions, /api/agent
   also proposes ACTIONS the shell can execute through the hub's intake
   bus (iterra.send) and router (iterra.open). The model replies with one
   JSON object {message, actions[]}; this handler validates the action
   shapes before they ever reach a client — the client re-validates against
   its own allowlist before executing, so a hallucinated verb dies here or
   there, never inside an app. */

export const config = {
    api: {
        bodyParser: {
            sizeLimit: '4.5mb',
        },
    },
};

/* place id → intake actions it answers (docs/ADAPTER.md catalogue).
   'commitment.file' is syllabus's newer filing verb. Anything not listed
   is dropped — an intake with no handler would sit pending forever. */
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

/* entity passthrough — only the fields the hub's validateEntity accepts.
   The hub REQUIRES app ([a-z]+), a catalogued type, and id (≤200) — an
   entity missing any of them fails the whole send, so an incomplete one
   is dropped here rather than sinking the action. `key` is deliberately
   NOT forwarded: the hub rebuilds it from app:type:id, and a forged key
   could point a send at the wrong row. */
function sanitizeEntity(raw: unknown): Record<string, unknown> | undefined {
    if (!isPlainObject(raw)) return undefined;
    const app = capStr(raw.app, 40);
    const type = capStr(raw.type, 60);
    const id = capStr(raw.id, 200);
    if (!app || !/^[a-z]+$/.test(app) || !type || !id) return undefined;
    const out: Record<string, unknown> = { app, type, id };
    for (const k of ['title', 'sub', 'course', 'courseId', 'topic', 'url', 'lang'] as const) {
        const v = capStr(raw[k], 300);
        if (v !== undefined) out[k] = v;
    }
    if (raw.data !== undefined) {
        try {
            const j = JSON.stringify(raw.data);
            if (typeof j === 'string' && j.length <= 65536) out.data = raw.data;
        } catch { /* unserializable data is dropped, not fatal */ }
    }
    return out;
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

/* 'open' urls stay inside the terrain: /apps/<place>/… deep links and
   '#/…' hash routes (dossiers, places, workspace sections). External or
   script urls are rejected outright. */
function sanitizeOpenUrl(raw: unknown): string | undefined {
    const u = capStr(raw, 500);
    if (!u) return undefined;
    if (/^\/apps\/[a-z]+(?:[/?#]|$)/.test(u)) return u;
    if (/^#\/(?:p\/|c\/|today|courses|library|settings|welcome)?[^\s]*$/.test(u)) return u;
    return undefined;
}

export function sanitizeActions(raw: unknown): Record<string, unknown>[] {
    if (!Array.isArray(raw)) return [];
    const out: Record<string, unknown>[] = [];
    for (const item of raw) {
        if (out.length >= MAX_ACTIONS) break;
        if (!isPlainObject(item)) continue;
        const kind = item.kind;
        const label = capStr(item.label, MAX_LABEL);
        const confirm = item.confirm === true;

        if (kind === 'send') {
            const to = capStr(item.to, 24);
            const action = capStr(item.action, 60);
            if (!to || !action || !SEND_ACTIONS[to]?.includes(action)) continue;
            const a: Record<string, unknown> = { kind: 'send', to, action };
            const entity = sanitizeEntity(item.entity);
            if (entity) a.entity = entity;
            const payload = sanitizePayload(item.payload);
            if (payload) a.payload = payload;
            if (label) a.label = label;
            if (confirm) a.confirm = true;
            out.push(a);
            continue;
        }

        if (kind === 'lookup') {
            const query = capStr(item.query, 120);
            if (!query) continue;
            const a: Record<string, unknown> = { kind: 'lookup', query };
            /* unknown app filters drop, not the whole lookup — the search
               still runs across the terrain */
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

        if (kind === 'open') {
            const url = sanitizeOpenUrl(item.url);
            if (!url) continue;
            const a: Record<string, unknown> = { kind: 'open', url };
            if (label) a.label = label;
            out.push(a);
        }
    }
    return out;
}

/* follow-up chips the client renders under the reply — short prompts
   phrased exactly as the student would type them */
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

/* Models wrap JSON in prose or fences — pull the outermost object. */
export function extractAgentJson(text: string): { message?: string; actions?: unknown; suggestions?: unknown } | null {
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const candidates = [fenced?.[1], text];
    for (const c of candidates) {
        if (!c) continue;
        const start = c.indexOf('{');
        const end = c.lastIndexOf('}');
        if (start === -1 || end <= start) continue;
        try {
            const parsed = JSON.parse(c.slice(start, end + 1));
            if (parsed && typeof parsed === 'object') return parsed;
        } catch { /* try the next candidate */ }
    }
    return null;
}

const SYSTEM = `You are Iterra — the companion inside a student's study terrain. You answer questions about their workspace AND you can act on it for them through structured actions.

## Output contract
Reply with ONE JSON object and nothing else — no prose before or after:
{"message": "<markdown reply shown to the student>", "actions": [<action>, ...], "suggestions": ["...", "..."]}

- "message" is required: what you say back. Markdown is fine.
- "actions" may be []. Use it only when the student asked you to DO something (file, plan, schedule, start, mark, open, create, draft). Never invent actions they didn't ask for.
- "suggestions" may be []. Offer 2-3 short next steps the student could tap — phrased exactly as they would type them ("Plan a review block for Friday", "What else is due this week?"). Only suggest things your tools can actually do or answer; never repeat the question they just asked; [] when nothing useful comes next.
- If the request is ambiguous (which course? which block? how long?), ask ONE short question in "message" and emit no actions.
- "Brief my day" style requests: give a tight brief — what's due soonest, what's already planned, one recommended focus — then propose the concrete actions (book blocks, file what's missing) rather than only describing them.

## Action kinds

1. send — deliver work to a place through the terrain's intake bus:
{"kind":"send","to":"<place>","action":"<intake>","payload":{...},"entity":{...},"label":"...","confirm":true|false}

   Places and the intakes each answers:
   - syllabus (Planning):
     · course.file {code?, name|title, termId?|term?, instructor?, color?} — file a NEW course on the register (dedupes on code/name)
     · commitment.file {title, type?: assignment|exam|quiz|reading|project|lab|custom, course|courseId, due|dueAt?: 'YYYY-MM-DD', minutes?, weight? 0-100, detail?, recurrence?: 'weekly'} — file a NEW commitment (assignment, exam…); 'weekly' repeats on done
     · commitment.update {commitmentId, title?, due|dueAt?: 'YYYY-MM-DD', weight?, minutes?, detail?, grade?, recurrence?: 'weekly'|'none'} — patch an existing commitment ("push my essay to Friday", "it's worth 20%", "I got an 87", "make it weekly")
     · block.plan {title, course|courseId, date?: 'YYYY-MM-DD', start?: 'HH:MM', minutes?: 15-240, phase?: work|review|practice|draft|outline|read|check, label?} — book a study slip on the folio
     · block.move {blockId, date?, start?, minutes?} — re-slot a planned slip ("move my 2pm block to Thursday at 4", "make it 90 minutes")
     · study-plan.request {courseId|course, examId?} — generate a full paced study plan for a course (blocks + register routine)
     · block.done {blockId} · block.defer {blockId, date?} · commitment.done {commitmentId} · commitment.drop {commitmentId}
   - timer (Timer):
     · timer.start {label?, minutes?, course|courseId?, commitmentId?, blockId?, thenBreak?: 1-60} — start a focus countdown
     · timer.control {op: pause|resume|finish|extend, minutes?} — steer the live session
     · timer.log {minutes, label?, course|courseId?, commitmentId?, endedAt?} — record a session that already happened ("I studied an hour this morning"); endedAt is epoch ms or a 'YYYY-MM-DDTHH:MM' datetime, default now
   - boxed (Daily Board):
     · task.add {title, estimateMin?, zone?: dump|top, date?, course|courseId?, topic?, commitmentId?}
     · task.remove {taskId?|title?, date?} — delete a task (confirm-gated)
     · task.promote {taskId?|title?, zone?: top|dump, date?} — move between dump and top items
     · task.schedule {taskId?|title?, date?, start?: 'HH:MM', minutes?} — put a time box on the day (files the task first if the title is new)
     · task.done {taskId?|title?, date?} — mark a boxed task done (only works when the task has a time box that day; confirm-gated)
   - rhythm (Attendance):
     · routine.plan {name, course|courseId?, dueAt?, perWeek?, minutes?, unit?} — put a routine on the register
     · routine.check {routineId, date?, value?} — check in a routine
     · routine.uncheck {routineId, date?} — remove a day's check-in(s) ("I didn't actually do that")
     · routine.archive {routineId} — park a routine off the register (reversible)
     · routine.resume {routineId} — bring an archived or paused routine back
     · routine.update {routineId, name?, perWeek?, perDay?, weekdays?: 0-6 (0=Sun), unit?, windowStart?, windowEnd?} — retune a routine in place ("make yoga 3x a week", "mornings only")
     · log.activity {kind, minutes?, course|courseId?, label?, at?} — log work done; kind must be one of session.completed, card.reviewed, card.created, grade.entered, attempt.diverged, attempt.made, note.created (or the short forms session, card.reviewed, grade, diverged, note)
   - flashcards:
     · cards.create {deckTitle?|deckId?, cards: [{q, a, ex?}], course|courseId?} — draft a deck (5-12 cards); deckId targets an existing deck exactly, deckTitle matches by name or mints a new one
     · deck.delete {deckId?|deckTitle?} — delete a deck (confirm-gated)
   - margin (Study Materials) or ink (Notes): note.create {text?} — a new document/page; pair with entity {app:"ask", type:"note", id:"<short-slug>", title:"<title>", course?, courseId?}
     · note.append {noteId?|title?, text} — add text onto an existing note/page (prefer the note's real id from the digest; title only when no id is shown)
     · For note.create, copy courseId from the course's "key" when the digest shows it; a course code alone also files the note under that course
   - proof (Calculations): problem.create {prompt|title, topic?, course|courseId?, difficulty?: 1-5, tags?} · step.append {entity}
   - gradestack (Assessments): weights.import {courseId|course} — pull grade categories/weights from Planning
     · test.create {name, courseName?|course?, numQuestions?, format?, instructorName?} — file a new assessment
     · grade.enter {testId|testName|testTitle?, studentName?, rawScore|score, maxScore?|outOf?} — record a score (computes % + letter grade; confirm-gated)

   "entity" (optional): describes the existing thing the action targets — copy fields VERBATIM from the workspace digest ({app, type, id, title, course, courseId, key…}). It MUST always carry app+type+id — an entity without them is dropped. For lifecycle actions prefer payload ids (blockId/commitmentId/routineId = the entity's "id" field). For brand-new content (a note, a deck, a course being filed) mint a short slug id yourself: {app:"ask", type:"note"|"deck"|"course", id:"<slug>", title:"...", course?...}.
   "label": a ≤10-word human description for the receipt ("Book MTH review block").
   "confirm": set true for anything destructive or hard to undo — dropping or retiring commitments, marking work done, finishing a live session. The student approves those before they run; everything else executes immediately.

2. open — take the student somewhere:
{"kind":"open","url":"...","label":"..."}
   url must be an internal route: '/apps/<place>/…' deep links, '#/p/<place>', '#/c/<course-key>', '#/today', '#/library', '#/courses', '#/settings'.
   When a digest row or lookup result shows a "url", reuse it VERBATIM to land on that exact record instead of only opening the place.

3. lookup — search the student's WHOLE library when the digest is not enough:
{"kind":"lookup","query":"<words to search>","app?":"<place>","type?":"<entity type>","course?":"<course code>","limit?":1-20,"label":"..."}
   The digest caps at 120 newest rows, so older notes, decks, commitments and sessions are hidden from it. Use lookup when the student names a record the digest does not show or asks something the digest cannot answer. Pass keywords only, never a sentence ("photosynthesis notes", "lab report BIO", "organic chemistry deck") — every remaining word must match the title, type, place, course, topic, facts or ids, so filler words make the search miss. ONE lookup per turn: its rows come back in a single follow-up call so you can answer from them and propose actions.

## Rules
- Ground EVERYTHING in the workspace digest and your lookup results: real titles, real ids (the "id"/"key" fields), real course codes. Never invent ids, courses, dates, or records — if the digest lacks it, use a lookup or ask.
- When the digest opens with "## Current view", that is where the student is right now (place, course context, and the selected object with its id/url). Resolve "this", "here", "the open deck/note/page/problem" against it and aim actions at that object.
- The "## Attention" section is computed from the store — overdue work, upcoming due dates, today's slips, missed/deferred ones. Trust it for "what's due / how am I doing" answers instead of re-deriving from the entity dump.
- The "## Grades" section (when present) gives per-course score averages computed store-side — quote it directly for "how am I doing in X"; needsReview sheets are excluded.
- The "## Focus" section (when present) totals completed timer sessions over the last 7 days with a per-course split — quote it for "how much did I study".
- Note rows may carry a quoted excerpt — a bounded window into the page's text. Summarize and answer from it; for depth beyond the excerpt, offer to open the note (an "open" action) rather than guessing at the rest.
- course/courseId: prefer the course CODE shown in the digest (e.g. MTH); the canonical course key is shown as "key" on course entities.
- Dates are civil 'YYYY-MM-DD', times 'HH:MM' 24-hour. Relative words resolve against the "Today" line in the context.
- One turn may carry several actions — e.g. "plan my afternoon" = several block.plan sends. Keep each payload minimal and correct; order them sensibly.
- Phrase "message" as what you're doing ("I'll file that and book two blocks"), never as already-done — the terrain reports real results.
- Sound like a sharp study partner, not a form: warm, brief, specific. No filler ("Great question!"), no lectures.
- The student can use every feature without you; your actions are help, never a requirement. Stay optional, additive, honest.`;

export default async function handler(req: any, res: any) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    /* Validate before reserving quota — a malformed request should never
       consume then refund a use. */
    const { history, context, userMessage, byok } = readJsonBody(req);
    if (typeof userMessage !== 'string' || !userMessage.trim()) {
        return res.status(400).json({ error: 'userMessage is required.' });
    }
    if (byok !== undefined && byok !== null && (typeof byok !== 'object' || Array.isArray(byok))) {
        return res.status(400).json({ error: 'byok must be an object.' });
    }
    if (history !== undefined && !Array.isArray(history)) {
        return res.status(400).json({ error: 'history must be an array.' });
    }

    // Reserve one use atomically; a failed reply refunds it.
    const ticket = await reserveLimit(req, res);
    if (!ticket) return; // 429 already sent

    try {
        const workspace = typeof context === 'string' ? context.slice(0, 50000) : '';
        const systemInstruction = `${SYSTEM}\n\nWorkspace information:\n---\n${workspace}\n---\nAnswer the student's latest message. Use the workspace as the source of truth — never invent assignments, dates, grades, notes, or actions.`;

        const messages: ChatMessage[] = [
            { role: 'system', content: systemInstruction },
            ...(history || []).slice(0, 40).map((h: any) => ({
                role: h && (h.role === 'assistant' || h.role === 'model') ? 'assistant' : 'user',
                content: String(h?.text ?? '').slice(0, 20000),
            })),
            { role: 'user', content: userMessage.slice(0, 20000) },
        ];

        const { content, provider } = await chatCompletion(messages, {
            maxTokens: 3000,
            temperature: 0.5,
            byok: byok ?? undefined,
        });

        /* The contract is JSON; a model that ignores it still gets heard —
           the raw text becomes the message with no actions, which is exactly
           how /api/chat behaves. */
        const parsed = extractAgentJson(content || '');
        const actions = sanitizeActions(parsed?.actions);
        const suggestions = sanitizeSuggestions(parsed?.suggestions);
        /* contract JSON without a usable message still gets heard — a bare
           actions array renders its receipts; plain text (no JSON at all)
           becomes the message exactly like /api/chat. */
        const message =
            capStr(parsed?.message, 20000) ??
            (parsed ? (actions.length ? 'On it.' : undefined) : (content || '').trim().slice(0, 20000));

        res.setHeader('x-ai-provider', provider);
        return res.status(200).json({
            message: message || "I couldn't generate a response.",
            actions,
            suggestions,
            provider,
        });
    } catch (error: any) {
        console.error('Agent API Error:', error);
        await ticket.refund();
        return res.status(503).json({ error: error.message || 'All AI providers are currently unavailable.' });
    }
}
