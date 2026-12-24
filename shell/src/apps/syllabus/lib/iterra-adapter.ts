/* ── iterra adapter — syllabus's door to the canonical store ──────────────────
   Contract: docs/ADAPTER.md. This file is the ONLY place `iterra.adapter()`
   is called; the commons/index/feed ambient layer stays in lib/iterra.ts.

   Syllabus is the course-registry owner: its Term/Course/Commitment/WorkBlock
   records mirror into `iterra.store` so siblings can resolve `courseId`,
   read the plan, and attach sessions/cards/grades against real entities.
   Store writes are incremental — only the entity that changed is put. */

import { useFolio } from '../store';
import { execCommand } from '../../../integration/commands';
import { addDaysISO, clamp, diffDaysISO, dueDateISO, isoAtTime, localTimeHHMM, todayISO } from './utils';
import type { Commitment, CommitmentType, Course, Term, WorkBlock } from './types';
import type { ProposedBlock } from './schedule';
import { flushNativeStore } from '../../../integration/nativePersistence';

declare const window: any;

const APP = 'syllabus';
const COURSE_KEY = 'syllabus:course:';
const DAY_MS = 24 * 60 * 60 * 1000;

// ── entity builders (pure — contract-tested) ─────────────────────────────────

export function termEntity(t: Term) {
  return {
    type: 'term',
    id: t.id,
    title: t.name,
    url: '/apps/syllabus/',
    data: { startDate: t.startDate, endDate: t.endDate, timezone: t.timezone },
  };
}

/** Gradebook categories the registrar actually knows: commitment weight
 *  totals by type — e.g. { exam: 50, assignment: 30 }. Omitted when the
 *  course carries no weighted commitments. */
export function courseCategories(
  c: Course,
  commitments: Record<string, Commitment>,
): Record<string, number> | undefined {
  const w: Record<string, number> = {};
  for (const k of Object.values(commitments)) {
    if (k.courseId !== c.id || k.status === 'dropped' || !k.weight) continue;
    w[k.type] = (w[k.type] ?? 0) + k.weight;
  }
  return Object.keys(w).length ? w : undefined;
}

export function courseEntity(c: Course, categories?: Record<string, number>) {
  return {
    type: 'course',
    id: c.id,
    title: c.name,
    course: c.code,
    /* the dossier is a course's real front door — deeper than the folio root */
    url: c.code ? `#/c/${encodeURIComponent(c.code)}` : '/apps/syllabus/',
    data: {
      code: c.code,
      termId: c.termId,
      color: c.color,
      instructor: c.instructor,
      targetGrade: c.targetGrade,
      archived: c.archived || undefined,
      categories,
    },
  };
}

export function commitmentEntity(c: Commitment, code?: string) {
  return {
    type: 'commitment',
    id: c.id,
    courseId: `${COURSE_KEY}${c.courseId}`,
    course: code,
    title: c.title,
    sub: c.type,
    url: `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`,
    data: {
      type: c.type,
      dueAt: c.dueAt,
      weight: c.weight,
      status: c.status,
      estimatedMinutes: c.estimatedMinutes,
      loggedMinutes: c.loggedMinutes,
      grade: c.grade,
      pinned: c.pinned || undefined,
    },
  };
}

export function blockEntity(b: WorkBlock, c?: Commitment, code?: string) {
  return {
    type: 'block',
    id: b.id,
    courseId: c ? `${COURSE_KEY}${c.courseId}` : undefined,
    course: code,
    title: b.label || c?.title || 'a block',
    url: `/apps/syllabus/?block=${encodeURIComponent(b.id)}`,
    data: {
      commitmentId: b.commitmentId,
      plannedDate: b.plannedDate,
      plannedStart: b.plannedStart,
      plannedMinutes: b.plannedMinutes,
      actualMinutes: b.actualMinutes,
      state: b.state,
      phase: b.phase,
      score: b.score,
    },
  };
}

// ── canonical-store mirror ───────────────────────────────────────────────────

// key -> serialized entity, so each subscribe pass writes only real changes
let lastMirror: Record<string, string> | null = null;
let seenCourses: Set<string> | null = null;
// commitment id -> prior state, for transition events (same pattern as the
// ambient layer's lastBlockStates in lib/iterra.ts)
let lastCommitState: Record<string, { status: string; dueSoon: boolean }> | null = null;

function isDueSoon(c: Commitment, now: number): boolean {
  if (c.status !== 'open' || typeof c.dueAt !== 'string') return false;
  const delta = new Date(c.dueAt).getTime() - now;
  return delta >= 0 && delta <= DAY_MS;
}

function putEntity(e: Record<string, unknown>): Promise<boolean> {
  const it = window.iterra;
  return Promise.resolve(it.store.put({ app: APP, ...e }))
    .then((r: any) => {
      if (!r?.ok) {
        console.warn('iterra store.put rejected:', r?.error ?? r);
        return false;
      }
      return true;
    })
    .catch(() => false);
}

function removeEntity(key: string): Promise<boolean> {
  const it = window.iterra;
  try {
    return Promise.resolve(it.store.remove?.(key)).then(() => true).catch(() => false);
  } catch {
    return Promise.resolve(false);
  }
}

/* keys whose last write was rejected, keyed to their wire shape — a
   permanently-invalid entity must not retry every mirror pass, but a
   CHANGED shape earns a fresh attempt (the margin adapter's contract).
   Removals retry until they land — an unreachable remove ghosts the
   entity in Search/dossiers forever. */
const failedPublishes = new Map<string, string>();
const failedRemovals = new Set<string>();

function emitEvent(type: string, payload: Record<string, unknown>) {
  const it = window.iterra;
  try {
    it.events?.emit?.(type, { app: APP, ...payload });
  } catch {
    /* journal is best-effort */
  }
}

/** Full diff pass over the folio. Baseline (first booted pass) mirrors every
 *  entity but emits no events; later passes put changed entities, remove
 *  deleted keys, and emit transition events. Mirror writes run inside the
 *  store's subscribe path — a throw must never reach the app's own set(). */
export function mirrorFolio() {
  mirrorQueue = mirrorQueue.then(async () => {
    await flushNativeStore('syllabus.folio.v1');
    mirrorFolioInner();
  }).catch((e) => {
    console.warn('iterra mirror is waiting for committed Planning data:', e);
  });
}

let mirrorQueue: Promise<void> = Promise.resolve();

function durableIntake<T>(handler: (record: any) => Promise<T> | T) {
  return async (record: any): Promise<T> => {
    await whenBooted();
    await flushNativeStore('syllabus.folio.v1');
    const result = await handler(record);
    await flushNativeStore('syllabus.folio.v1');
    return result;
  };
}

function mirrorFolioInner() {
  const it = window.iterra;
  if (!it?.store?.put) return;
  const s = useFolio.getState();
  if (!s.booted) return;

  const now = Date.now();
  const next: Record<string, string> = {};

  for (const t of Object.values(s.terms)) {
    const e = termEntity(t);
    next[`${APP}:term:${e.id}`] = JSON.stringify(e);
  }
  for (const c of Object.values(s.courses)) {
    const e = courseEntity(c, courseCategories(c, s.commitments));
    next[`${APP}:course:${e.id}`] = JSON.stringify(e);
  }
  for (const c of Object.values(s.commitments)) {
    const e = commitmentEntity(c, s.courses[c.courseId]?.code);
    next[`${APP}:commitment:${e.id}`] = JSON.stringify(e);
  }
  for (const b of Object.values(s.blocks)) {
    const c = s.commitments[b.commitmentId];
    const e = blockEntity(b, c, c ? s.courses[c.courseId]?.code : undefined);
    next[`${APP}:block:${e.id}`] = JSON.stringify(e);
  }

  const baseline = lastMirror === null;
  for (const [key, json] of Object.entries(next)) {
    if (lastMirror && lastMirror[key] === json) continue;
    if (failedPublishes.get(key) === json) continue;
    void putEntity(JSON.parse(json)).then((ok) => {
      if (ok) failedPublishes.delete(key);
      else failedPublishes.set(key, json);
    });
  }
  if (lastMirror) {
    for (const key of Object.keys(lastMirror)) {
      if (!(key in next)) {
        void removeEntity(key).then((ok) => { if (!ok) failedRemovals.add(key); });
      }
    }
  }
  /* retry removals that failed last pass — a ghosted entity outlives the
     mirror's memory otherwise. Once the row exists again the pin drops. */
  for (const key of [...failedRemovals]) {
    if (key in next) { failedRemovals.delete(key); continue; }
    void removeEntity(key).then((ok) => { if (ok) failedRemovals.delete(key); });
  }
  for (const key of [...failedPublishes.keys()]) {
    if (!(key in next)) failedPublishes.delete(key);
  }
  lastMirror = next;

  if (!baseline && lastCommitState) {
    for (const c of Object.values(s.courses)) {
      if (!seenCourses!.has(c.id)) {
        emitEvent('course.registered', {
          courseId: `${COURSE_KEY}${c.id}`,
          course: c.code,
          title: c.name,
          url: c.code ? `#/c/${encodeURIComponent(c.code)}` : '/apps/syllabus/',
        });
      }
    }
    for (const c of Object.values(s.commitments)) {
      const prior = lastCommitState[c.id];
      if (!prior) continue; // filed after baseline — not a transition
      const dueSoon = isDueSoon(c, now);
      const code = s.courses[c.courseId]?.code;
      if (!prior.dueSoon && dueSoon) {
        emitEvent('assignment.due', {
          commitmentId: c.id,
          courseId: `${COURSE_KEY}${c.courseId}`,
          course: code,
          title: c.title,
          dueAt: c.dueAt,
          url: `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`,
        });
      }
      if (prior.status !== c.status && (c.status === 'done' || (c.status as string) === 'completed')) {
        emitEvent('assignment.completed', {
          commitmentId: c.id,
          courseId: `${COURSE_KEY}${c.courseId}`,
          course: code,
          title: c.title,
          url: `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`,
        });
      } else if (prior.status !== c.status && c.status === 'dropped') {
        /* a drop is a deliberate close — journal it like a completion so
           the audit trail shows why the work left the live surfaces */
        emitEvent('assignment.dropped', {
          commitmentId: c.id,
          courseId: `${COURSE_KEY}${c.courseId}`,
          course: code,
          title: c.title,
          url: `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`,
        });
      }
    }
  }

  seenCourses = new Set(Object.keys(s.courses));
  const states: typeof lastCommitState = {};
  for (const c of Object.values(s.commitments)) {
    states[c.id] = { status: c.status, dueSoon: isDueSoon(c, now) };
  }
  lastCommitState = states;
}

// ── workflow E — study-plan.request ─────────────────────────────────────────

const stripIntakeParam = (id?: string) => {
  try {
    // integrated mode carries the query inside the hash: #/p/syllabus?intake=<id>
    const h = window.location.hash;
    const qi = h.indexOf('?');
    if (qi === -1) return;
    const q = new URLSearchParams(h.slice(qi + 1));
    if (id && q.get('intake') !== id) return;
    if (!q.has('intake')) return;
    q.delete('intake');
    const rest = q.toString();
    window.location.hash = h.slice(0, qi) + (rest ? '?' + rest : '');
  } catch {
    /* cosmetic only */
  }
};

const median = (xs: number[]): number => {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

const entityMinutes = (e: any): number => {
  const d = e?.data ?? {};
  const v = d.minutes ?? d.actualMinutes ?? d.durationMin ?? d.loggedMinutes;
  return typeof v === 'number' && v > 0 ? v : 0;
};

const isWeakEntity = (e: any): boolean => {
  const d = e?.data ?? {};
  return (
    d.weak === true ||
    d.status === 'diverged' ||
    d.result === 'diverged' ||
    d.outcome === 'diverged' ||
    d.verdict === 'diverged' ||
    d.flag === 'weak'
  );
};

const topicOf = (e: any): string | null => {
  const t = e?.topic ?? e?.data?.topic ?? e?.title ?? e?.data?.title;
  return typeof t === 'string' && t.trim() ? t.trim() : null;
};

const hhmm = (minutes: number): string => {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const parseHHMM = (v: string): number => {
  const [h, m] = String(v || '18:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 18) * 60 + (Number.isFinite(m) ? m : 0);
};

/** Build a cross-app study plan for a course: due flashcards pace the days,
 *  weak proof topics get one block each, timer history sizes the blocks.
 *  Blocks are written through acceptProposals so they land as real slips —
 *  dedup, ordering, and the 'plan generated' stir all come free. */
/* a boot drain can claim an intake before the folio's store has booted —
   waiting is honest, fake-delivering isn't: throw on timeout so the hub
   releases the claim and a later drain delivers for real. */
function whenBooted(timeoutMs = 9000): Promise<void> {
  const t0 = Date.now();
  return new Promise((res, rej) => {
    const tick = () => {
      if (useFolio.getState().booted) return res();
      if (Date.now() - t0 > timeoutMs) return rej(new Error('syllabus folio not booted'));
      setTimeout(tick, 120);
    };
    tick();
  });
}

export async function studyPlan(rec: any): Promise<{ url: string | null; toast?: string }> {
  const it = window.iterra;
  if (!it?.store?.list) return { url: null };
  await whenBooted();
  const s = useFolio.getState();
  const p = rec?.payload ?? rec?.entity?.data ?? {};

  // courseId arrives as a canonical key ('syllabus:course:<id>'); accept a
  // bare local id or a display code too — senders aren't required to know
  // our internal key shape beyond the canonical one. A palette send of the
  // course ENTITY carries neither — the entity itself is the course.
  const rawKey = String(
    p.courseId ??
    (rec?.entity?.type === 'course' ? (rec.entity.courseId ?? rec.entity.key ?? rec.entity.id) : rec?.entity?.courseId) ??
    '',
  );
  const courseName = p.course ?? rec?.entity?.course;
  const localId = rawKey.startsWith(COURSE_KEY) ? rawKey.slice(COURSE_KEY.length) : rawKey;
  const codeMatch = (c: any, want?: string) =>
    !!want && String(c.code || '').trim().toLowerCase() === String(want).trim().toLowerCase();
  const course =
    s.courses[localId] ??
    Object.values(s.courses).find(
      (c) => codeMatch(c, courseName) || codeMatch(c, localId),
    );
  if (!course) {
    const asked = courseName || localId;
    return {
      url: null,
      toast: asked ? `No course “${asked}” in Planning — add it first` : 'study plan needs a course',
    };
  }
  const courseKey = `${COURSE_KEY}${course.id}`;
  const today = todayISO();

  const listSafe = (f: Record<string, string>): Promise<any[]> =>
    it.store.list(f).then((r: any) => r ?? []).catch(() => []);

  const [cards, proofs, sessions] = await Promise.all([
    listSafe({ app: 'flashcards', type: 'card', courseId: courseKey }),
    listSafe({ app: 'proof', courseId: courseKey }),
    listSafe({ app: 'timer', type: 'session', courseId: courseKey }),
  ]);

  const now = Date.now();
  const dueCards = cards.filter((e: any) => {
    const d = e?.data?.dueAt ?? e?.data?.due ?? e?.dueAt;
    return d && new Date(d).getTime() <= now;
  });

  // weak topics = flagged proof attempts/problems, most-flagged first
  const topicCounts = new Map<string, number>();
  for (const e of proofs) {
    if (e.type !== 'attempt' && e.type !== 'problem') continue;
    if (!isWeakEntity(e)) continue;
    const t = topicOf(e);
    if (t) topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  }
  const weakTopics = [...topicCounts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);

  // typical session length = median logged minutes, clamped into a sane block
  const size = clamp(
    Math.round(median(sessions.map(entityMinutes).filter(Boolean)) || 45),
    20,
    60,
  );

  // anchor: the exam this plan is for — explicit, else nearest upcoming
  // exam/quiz, else the course's next open commitment, else file one.
  const examId = p.examId
    ? String(p.examId).replace(/^syllabus:commitment:/, '')
    : null;
  const open = Object.values(s.commitments)
    .filter((c) => c.courseId === course.id && c.status === 'open')
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  let anchor: Commitment | undefined =
    (examId ? s.commitments[examId] : undefined) ??
    open.find((c) => c.type === 'exam' || c.type === 'quiz') ??
    open[0];

  const term = s.terms[course.termId];
  const fallbackTarget =
    term?.endDate && term.endDate >= today ? term.endDate : addDaysISO(today, 7);
  const target = anchor?.dueAt ? dueDateISO(anchor.dueAt) : fallbackTarget;

  if (!anchor) {
    anchor = s.addCommitment({
      courseId: course.id,
      type: 'custom',
      title: `${course.code || course.name} — study plan`,
      detail: 'Filed by study-plan.request so plan blocks have somewhere to live.',
      dueAt: isoAtTime(target, '23:59'),
      weight: 0,
      estimatedMinutes: 0,
      pinned: false,
    });
  }

  const days = clamp(diffDaysISO(today, target) + 1, 1, 14);
  const cardsPerDay = dueCards.length ? clamp(Math.ceil(dueCards.length / 40), 1, 3) : 0;
  const topicQueue = weakTopics.slice(0, days);

  const proposals: ProposedBlock[] = [];
  for (let d = 0; d < days; d++) {
    const date = addDaysISO(today, d);
    let cursor = parseHHMM(s.settings.studyWindowStart);
    for (let i = 0; i < cardsPerDay; i++) {
      proposals.push({
        commitmentId: anchor.id,
        plannedDate: date,
        plannedStart: hhmm(cursor),
        plannedMinutes: size,
        phase: 'review',
        label: 'review due cards',
        reasons: [`study plan — ${dueCards.length} cards due before ${target}`],
        score: 0,
        late: false,
      });
      cursor += size + 10;
    }
    const topic = topicQueue[d];
    if (topic) {
      proposals.push({
        commitmentId: anchor.id,
        plannedDate: date,
        plannedStart: hhmm(cursor),
        plannedMinutes: size,
        phase: 'practice',
        label: `weak topic: ${topic}`,
        reasons: [`study plan — flagged weak/diverged in proof`],
        score: 0,
        late: false,
      });
    }
  }

  stripIntakeParam(rec?.id);
  const made = proposals.length ? s.acceptProposals(proposals) : [];

  /* the plan also lands on the register: a 'study <anchor>' routine scoped
     to the exam date, same cadence the blocks propose — so the habit loop
     sees it, not just the folio. Best-effort; a dead rhythm never fails
     the plan itself. */
  try {
    if (made.length && it.send) {
      it.send({
        to: 'rhythm',
        action: 'routine.plan',
        payload: {
          name: `study ${anchor.title}`,
          course: course.code || course.name,
          courseId: courseKey,
          dueAt: isoAtTime(target, '23:59'),
          perWeek: Math.min(7, Math.max(1, Math.round(days))),
          minutes: size,
          unit: 'min',
        },
      }).catch(() => {});
    }
  } catch { /* scaffold is best-effort */ }

  return {
    /* land on the first generated slip — same as block.plan */
    url: made.length ? `/apps/syllabus/?block=${encodeURIComponent(made[0].id)}` : null,
    toast: made.length
      ? undefined
      : 'Nothing to plan — no due cards or weak topics found for that course',
  };
}

// ── registration ─────────────────────────────────────────────────────────────

let registered = false;

export function registerAdapter() {
  if (registered) return;
  const it = window.iterra;
  if (!it?.adapter) return;
  registered = true;

  useFolio.subscribe(mirrorFolio);
  mirrorFolio();

  it.adapter({
    name: APP,
    title: 'Syllabus',
    intakes: {
      'study-plan.request': durableIntake(studyPlan),
      /* {code?, name|title, termId?|term?, instructor?, color?} → file a NEW
         course on the register — the agent's "set up my semester" path.
         Dedupes on code; lands on the course dossier. */
      'course.file': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const code = String(p.code ?? rec?.entity?.course ?? '').trim().slice(0, 40);
        const name = String(p.name ?? p.title ?? rec?.entity?.title ?? code).trim().slice(0, 120);
        if (!name) return { url: null, toast: 'course.file needs a name or code' };
        const existing = Object.values(s.courses).find(
          (c) => (code && String(c.code).toLowerCase() === code.toLowerCase()) ||
            String(c.name).toLowerCase() === name.toLowerCase(),
        );
        if (existing) {
          return {
            url: existing.code ? `#/c/${encodeURIComponent(existing.code)}` : '/apps/syllabus/',
            toast: `${existing.code || existing.name} is already filed`,
          };
        }
        /* term: explicit local/canonical id, a term name, or the active
           term (addCourse's own default). */
        const rawTerm = String(p.termId ?? p.term ?? '');
        const termKey = rawTerm.replace(/^syllabus:term:/, '');
        const term =
          s.terms[termKey] ??
          Object.values(s.terms).find(
            (t) => termKey && (t.id === termKey || String(t.name).toLowerCase() === termKey.toLowerCase()),
          );
        const COLORS = ['oxblood', 'hunter', 'navy', 'ochre', 'plum', 'teal', 'slate', 'rust'];
        try {
          const c = s.addCourse({
            name,
            code,
            instructor: typeof p.instructor === 'string' && p.instructor.trim() ? p.instructor.trim().slice(0, 120) : undefined,
            color: COLORS.includes(p.color) ? p.color : 'slate',
            termId: term?.id,
          });
          return { url: c.code ? `#/c/${encodeURIComponent(c.code)}` : '/apps/syllabus/' };
        } catch {
          return { url: null, toast: 'No active term — file a term in Planning first' };
        }
      }),
      /* {title, type?, course|courseId, due?|dueAt?, minutes?, weight?,
         detail?} → file a NEW commitment (assignment, exam, quiz…) on the
         course — the agent's "file this for me" path. Same course
         resolution as block.plan: canonical key, bare id, or display code. */
      'commitment.file': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const rawKey = String(
          p.courseId ??
          (rec?.entity?.type === 'course'
            ? rec.entity.courseId ?? rec.entity.key ?? rec.entity.id
            : rec?.entity?.courseId) ??
          '',
        );
        const courseName = p.course ?? rec?.entity?.course;
        const localId = rawKey.startsWith(COURSE_KEY) ? rawKey.slice(COURSE_KEY.length) : rawKey;
        const course =
          s.courses[localId] ??
          Object.values(s.courses).find(
            (c) => courseName && String(c.code).toLowerCase() === String(courseName).toLowerCase(),
          );
        if (!course) {
          const asked = courseName || localId;
          return {
            url: null,
            toast: asked ? `No course “${asked}” in Planning — add it first` : 'commitment.file needs a course',
          };
        }
        const title = typeof p.title === 'string' ? p.title.trim() : '';
        if (!title) return { url: null, toast: 'commitment.file needs a title' };
        const TYPES: CommitmentType[] = ['assignment', 'exam', 'quiz', 'reading', 'project', 'lab', 'custom'];
        const type = TYPES.includes(p.type) ? p.type : 'custom';
        const dueRaw = typeof p.due === 'string' ? p.due : typeof p.dueAt === 'string' ? p.dueAt.slice(0, 10) : '';
        const due = /^\d{4}-\d{2}-\d{2}$/.test(dueRaw) ? dueRaw : todayISO();
        const c = s.addCommitment({
          courseId: course.id,
          type,
          title,
          detail: typeof p.detail === 'string' && p.detail.trim() ? p.detail.trim().slice(0, 500) : undefined,
          dueAt: isoAtTime(due, '23:59'),
          weight: clamp(Math.round(Number(p.weight) || 0), 0, 100),
          estimatedMinutes: clamp(Math.round(Number(p.minutes) || 0), 0, 6000),
          pinned: false,
          /* 'weekly' → done spawns the next instance a week out — the
             agent's "reading every week" path */
          recurrence: p.recurrence === 'weekly' ? 'weekly' : undefined,
        });
        return { url: `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}` };
      }),
      /* {title, courseId?, course?, date?, minutes?, phase?, label?} → book a
         slip on the folio: the rhythm app files routine sessions here so
         'what's planned' and 'what was done' live on the same ledger.
         Hangs on a found-or-filed commitment in the resolved course. */
      'block.plan': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = rec?.payload ?? {};
        /* senders that only carry an entity (palette 'send to') still land
           in the right course — the entity's own course fields stand in
           when the payload doesn't spell one; a course entity sent bare
           IS the course (its key is the canonical course key) */
        const rawKey = String(
          p.courseId ??
          (rec?.entity?.type === 'course'
            ? rec.entity.courseId ?? rec.entity.key ?? rec.entity.id
            : rec?.entity?.courseId) ??
          '',
        );
        const courseName = p.course ?? rec?.entity?.course;
        const localId = rawKey.startsWith(COURSE_KEY) ? rawKey.slice(COURSE_KEY.length) : rawKey;
        const course =
          s.courses[localId] ??
          Object.values(s.courses).find(
            (c) => courseName && String(c.code).toLowerCase() === String(courseName).toLowerCase(),
          );
        /* {url:null} alone reads as silent success-with-nothing — say why
           through the rail so a send to a missing course isn't a dead end */
        if (!course) {
          const asked = courseName || localId;
          return {
            url: null,
            toast: asked ? `No course “${asked}” in Planning — add it first` : 'block.plan needs a course',
          };
        }
        const title = typeof p.title === 'string' && p.title.trim()
          ? p.title.trim()
          : `${course.code || course.name} — planned session`;
        const date = /^\d{4}-\d{2}-\d{2}$/.test(String(p.date || '')) ? String(p.date) : todayISO();
        const minutes = clamp(Math.round(Number(p.minutes) || 45), 15, 240);
        const start = /^\d{2}:\d{2}$/.test(String(p.start || '')) ? String(p.start) : '16:00';
        const phase = ['work', 'review', 'practice', 'draft', 'outline', 'read', 'check'].includes(p.phase)
          ? p.phase
          : undefined;

        /* a send carrying study material (an entity on the record, or an
           explicit materialRef) takes the typed command path: materialRef/
           Url/Title land on the block and a scheduledFor edge links them,
           so the slip's Start opens the deck/note/problem — the generic
           slip path can't carry provenance. Non-material entities (a
           course, a commitment) fall through to the plain slip. */
        const MATERIAL = new Set(['deck', 'card', 'note', 'problem', 'attempt', 'quiz', 'material', 'source']);
        const matRef =
          typeof p.materialRef === 'string' && p.materialRef ? p.materialRef
          : typeof p.material === 'string' && p.material ? p.material
          : rec?.entity && MATERIAL.has(rec.entity.type)
            ? rec.entity.key || `${rec.entity.app}:${rec.entity.type}:${rec.entity.id}`
            : null;
        if (matRef) {
          /* drains can invoke one intake through racing claims — a second
             run finds the same material+day slip and reuses it rather than
             stacking a copy (the dedup acceptProposals gives the generic
             path) */
          const existing = Object.values(s.blocks).find(
            (b) =>
              b.materialRef === matRef &&
              b.plannedDate === date &&
              b.state !== 'done' &&
              b.state !== 'missed',
          );
          if (existing) {
            return { url: `/apps/syllabus/?block=${encodeURIComponent(existing.id)}` };
          }
          const res = await execCommand('scheduleReviewBlock', {
            materialRef: matRef,
            title:
              (typeof p.title === 'string' && p.title.trim()) ||
              p.label ||
              (typeof rec?.entity?.title === 'string' ? rec.entity.title : undefined) ||
              undefined,
            plannedDate: date,
            plannedStart: start,
            plannedMinutes: minutes,
            phase,
            courseId: rawKey || undefined,
            course: p.course || course.code,
            idempotencyKey: rec?.id ? `block.plan:${rec.id}` : undefined,
          }).catch(() => null);
          if (res?.ok) return { url: res.url };
          /* material path failed (missing/unresolvable) — the generic slip
             still answers the ask; note the attachment didn't land */
          const made = bookGeneric();
          return {
            url: made.length ? `/apps/syllabus/?block=${encodeURIComponent(made[0].id)}` : null,
            toast: `Block planned — couldn't attach the material (${res?.error || 'not found'})`,
          };
        }

        const sourceTaskKey = rec?.entity?.app === 'boxed' && rec?.entity?.type === 'task' && typeof rec?.entity?.key === 'string'
          ? rec.entity.key : undefined;
        if (sourceTaskKey) {
          const sourceTitle = typeof rec?.entity?.title === 'string' && rec.entity.title.trim() ? rec.entity.title.trim() : title;
          const detail = 'Added from Daily Board';
          const commitment = Object.values(s.commitments).find(c => c.courseId === course.id && c.title === sourceTitle && c.detail === detail && c.status === 'open') ??
            s.addCommitment({ courseId: course.id, type: 'custom', title: sourceTitle, detail, dueAt: isoAtTime(date, '23:59'), weight: 0, estimatedMinutes: minutes, pinned: false });
          const planned = s.acceptProposals([{
            commitmentId: commitment.id, plannedDate: date, plannedStart: start, plannedMinutes: minutes,
            phase: phase || 'work', label: sourceTitle, reasons: ['sent from Daily Board'], score: 0, late: false,
          }]);
          try { await window.iterra?.events?.emit?.('commitment.planned', { commitmentId: commitment.id, sourceTaskKey }); } catch { /* sync will catch up next time */ }
          return {
            url: `/apps/syllabus/?${planned[0] ? `block=${encodeURIComponent(planned[0].id)}` : `commitment=${encodeURIComponent(commitment.id)}`}`,
            toast: `${sourceTitle} — added to Planning`,
          };
        }
        const made = bookGeneric();
        return {
          url: made.length ? `/apps/syllabus/?block=${encodeURIComponent(made[0].id)}` : null,
          toast: made.length ? undefined : 'An identical slip is already on the folio for that slot',
        };

        function bookGeneric() {
          const open = Object.values(s.commitments)
            .filter((c) => c.courseId === course.id && c.status === 'open')
            .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
          const anchor = open[0] ?? s.addCommitment({
            courseId: course.id,
            type: 'custom',
            title: `${course.code || course.name} — planned work`,
            detail: 'Filed by block.plan so incoming slips have somewhere to live.',
            dueAt: isoAtTime(date, '23:59'),
            weight: 0,
            estimatedMinutes: 0,
            pinned: false,
          });
          return s.acceptProposals([{
            commitmentId: anchor.id,
            plannedDate: date,
            plannedStart: start,
            plannedMinutes: minutes,
            phase: phase || 'work',
            label: p.label || title,
            reasons: ['planned from another app'],
            score: 0,
            late: false,
          }]);
        }
      }),
      /* {blockId} → stamp the slip done where it sits — Today's 'Mark done'
         completes off-clock work without a timer session. navigate:false:
         the point is staying on the surface that asked. completeBlock is
         idempotent, so a redelivered record returns 'already done'. */
      'block.done': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        /* senders may carry the canonical key ('syllabus:block:b1') where
           the local id ('b1') is wanted — accept both */
        const bid = (typeof p.blockId === 'string' ? p.blockId
          : (rec?.entity?.type === 'block' && typeof rec.entity.id === 'string' ? rec.entity.id : '')
        ).replace(/^syllabus:block:/, '');
        const b = bid ? s.blocks[bid] : undefined;
        if (!b) return { url: null, toast: 'that slip no longer exists' };
        const deep = `/apps/syllabus/?block=${encodeURIComponent(b.id)}`;
        if (b.state === 'done') return { url: deep, navigate: false, toast: `${b.label || 'Slip'} — already stamped` };
        if (b.state === 'missed' || b.state === 'deferred') {
          return { url: deep, navigate: false, toast: `${b.label || 'Slip'} is ${b.state} — reopen it on the folio first` };
        }
        const title = b.label || s.commitments[b.commitmentId]?.title || 'Slip';
        s.completeBlock(b.id);
        return { url: deep, navigate: false, toast: `${title} — stamped done` };
      }),
      /* {blockId, date?} → push the slip — defaults to tomorrow, stays
         'planned' on the new date (deferBlock with toDate reschedules
         rather than marking 'deferred'). Today's 'Push to tomorrow' —
         a slip you can't start shouldn't have to go 'missed'. */
      /* {commitmentId} → file a commitment done without opening the folio —
         dossier rows + Today check-offs send this. Weekly commitments spawn
         their next instance inside setCommitmentStatus (the recurrence
         chain rides along). navigate:false, same contract as block.done. */
      'commitment.done': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const cid = (typeof p.commitmentId === 'string' ? p.commitmentId
          : (rec?.entity?.type === 'commitment' && typeof rec.entity.id === 'string' ? rec.entity.id : '')
        ).replace(/^syllabus:commitment:/, '');
        const c = cid ? s.commitments[cid] : undefined;
        if (!c) return { url: null, toast: 'that commitment no longer exists' };
        const deep = `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`;
        if (c.status === 'done') return { url: deep, navigate: false, toast: `${c.title} — already filed done` };
        s.setCommitmentStatus(c.id, 'done');
        return { url: deep, navigate: false, toast: `${c.title} — filed done` };
      }),
      /* overdue work the student won't do shouldn't haunt Today — drop
         retires it without touching the grade ledger. Recurrence does NOT
         spawn on drop (done-only), matching the store semantics. */
      'commitment.drop': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const cid = (typeof p.commitmentId === 'string' ? p.commitmentId
          : (rec?.entity?.type === 'commitment' && typeof rec.entity.id === 'string' ? rec.entity.id : '')
        ).replace(/^syllabus:commitment:/, '');
        const c = cid ? s.commitments[cid] : undefined;
        if (!c) return { url: null, toast: 'that commitment no longer exists' };
        const deep = `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`;
        if (c.status === 'dropped') return { url: deep, navigate: false, toast: `${c.title} — already dropped` };
        if (c.status === 'done') return { url: deep, navigate: false, toast: `${c.title} — already filed done` };
        s.setCommitmentStatus(c.id, 'dropped');
        return { url: deep, navigate: false, toast: `${c.title} — dropped` };
      }),
      /* {commitmentId, title?, due?|dueAt?, weight?, minutes?, detail?} →
         patch an existing commitment in place — the agent's "push my essay
         to Friday" / "it's worth 20%" path. dueAt keeps the commitment's
         own time-of-day when the patch is date-only. */
      'commitment.update': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const cid = (typeof p.commitmentId === 'string' ? p.commitmentId
          : (rec?.entity?.type === 'commitment' && typeof rec.entity.id === 'string' ? rec.entity.id : '')
        ).replace(/^syllabus:commitment:/, '');
        const c = cid ? s.commitments[cid] : undefined;
        if (!c) return { url: null, toast: 'that commitment no longer exists' };
        const deep = `/apps/syllabus/?commitment=${encodeURIComponent(c.id)}`;
        const patch: Partial<Commitment> = {};
        if (typeof p.title === 'string' && p.title.trim()) patch.title = p.title.trim().slice(0, 140);
        const dueRaw = typeof p.due === 'string' ? p.due : typeof p.dueAt === 'string' ? p.dueAt : '';
        const dueDay = dueRaw.slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(dueDay)) {
          const keep = localTimeHHMM(c.dueAt);
          patch.dueAt = isoAtTime(dueDay, /^\d{2}:\d{2}$/.test(keep) ? keep : '23:59');
        }
        if (p.weight !== undefined) {
          const w = Math.round(Number(p.weight));
          if (Number.isFinite(w)) patch.weight = clamp(w, 0, 100);
        }
        if (p.minutes !== undefined) {
          const m = Math.round(Number(p.minutes));
          if (Number.isFinite(m)) patch.estimatedMinutes = clamp(m, 0, 6000);
        }
        if (typeof p.detail === 'string') patch.detail = p.detail.trim().slice(0, 500) || undefined;
        /* {grade} → the score that came back — "I got an 87 on the essay".
           0–100 number; letter grades are the model's job to convert. */
        const g = Number(p.grade);
        if (p.grade !== undefined && p.grade !== null && p.grade !== '') {
          if (!Number.isFinite(g) || g < 0 || g > 100) {
            return { url: deep, navigate: false, toast: `${c.title} — grade must be 0–100` };
          }
          patch.grade = Math.round(g);
        }
        /* recurrence: 'weekly' sets the repeating flag; 'none'/'' clears it */
        if (p.recurrence === 'weekly') patch.recurrence = 'weekly';
        else if (p.recurrence === 'none' || p.recurrence === '' || p.recurrence === null) patch.recurrence = undefined;
        if (!Object.keys(patch).length) {
          return { url: deep, navigate: false, toast: `${c.title} — nothing to change` };
        }
        s.updateCommitment(c.id, patch);
        const what = patch.dueAt ? `due ${dueDay}` : patch.title ? `renamed “${patch.title.slice(0, 40)}”` : 'updated';
        return { url: deep, navigate: false, toast: `${c.title} — ${what}` };
      }),
      'block.defer': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const bid = (typeof p.blockId === 'string' ? p.blockId
          : (rec?.entity?.type === 'block' && typeof rec.entity.id === 'string' ? rec.entity.id : '')
        ).replace(/^syllabus:block:/, '');
        const b = bid ? s.blocks[bid] : undefined;
        if (!b) return { url: null, toast: 'that slip no longer exists' };
        const deep = `/apps/syllabus/?block=${encodeURIComponent(b.id)}`;
        if (b.state === 'done') return { url: deep, navigate: false, toast: `${b.label || 'Slip'} is already stamped` };
        const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
        const to = typeof p.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date)
          ? p.date
          : tomorrow;
        s.deferBlock(b.id, 'pushed from Today', to as any);
        const title = b.label || s.commitments[b.commitmentId]?.title || 'Slip';
        return { url: deep, navigate: false, toast: `${title} — pushed to ${to === tomorrow ? 'tomorrow' : to}` };
      }),
      /* {blockId, date?, start?, minutes?} → re-slot a planned slip — the
         agent's "move my 2pm block to Thursday at 4" path. rescheduleBlock
         keeps it 'planned', refuses stamped slips, and carries the slip's
         provenance; minutes rides the same patch. navigate:false like the
         other slip verbs — the folio shows the move itself. */
      'block.move': durableIntake(async (rec: any) => {
        await whenBooted();
        const s = useFolio.getState();
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const bid = (typeof p.blockId === 'string' ? p.blockId
          : (rec?.entity?.type === 'block' && typeof rec.entity.id === 'string' ? rec.entity.id : '')
        ).replace(/^syllabus:block:/, '');
        const b = bid ? s.blocks[bid] : undefined;
        if (!b) return { url: null, toast: 'that slip no longer exists' };
        const deep = `/apps/syllabus/?block=${encodeURIComponent(b.id)}`;
        const title = b.label || s.commitments[b.commitmentId]?.title || 'Slip';
        if (b.state === 'done') {
          return { url: deep, navigate: false, toast: `${title} is stamped — un-stamp it before moving` };
        }
        const date = typeof p.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : '';
        const start = typeof p.start === 'string' && /^\d{2}:\d{2}$/.test(p.start) ? p.start : '';
        let minutes: number | undefined;
        if (p.minutes !== undefined) {
          const m = Math.round(Number(p.minutes));
          if (Number.isFinite(m)) minutes = clamp(m, 5, 600);
        }
        if (!date && !start && minutes === undefined) {
          return { url: deep, navigate: false, toast: `${title} — nothing to move` };
        }
        s.rescheduleBlock(b.id, (date || b.plannedDate) as any, start || undefined, minutes);
        const when = [date || b.plannedDate, start || b.plannedStart].filter(Boolean).join(' ');
        return { url: deep, navigate: false, toast: `${title} — moved to ${when}` };
      }),
    },
    wake: () => mirrorFolio(),
  });
}

registerAdapter();
