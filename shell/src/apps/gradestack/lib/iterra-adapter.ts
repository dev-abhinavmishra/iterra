/* ── iterra adapter — gradestack's door to the canonical store ────────────────
   Contract: docs/ADAPTER.md. This file is the ONLY place `iterra.adapter()`
   is called; the commons/index/feed ambient layer stays in lib/iterra.ts.

   The mark book mirrors each assessment (Test) and each scored sheet (Scan)
   into `iterra.store` so siblings can read real grades. courseId resolution
   is lazy — tests only carry a free-text courseName, and syllabus may publish
   the registry after gradestack has already mirrored — so unresolved names
   retry on every pass instead of fabricating a key. */

import { useEffect, useState } from 'react';
import { useStore } from '../store';
import type { QuestionFormat, Scan, Test } from '../store';
import { letterFor } from './grading';

declare const window: any;

const APP = 'gradestack';

// ── courseId resolution (byCode, lazily retried — never fabricated) ──────────

const courseKeyCache = new Map<string, string | null>();
let mirrorScheduled = false;

const normName = (v?: string): string => (v ?? '').trim().toLowerCase();

function scheduleMirror() {
  if (mirrorScheduled) return;
  mirrorScheduled = true;
  setTimeout(() => {
    mirrorScheduled = false;
    mirrorGradebook();
  }, 0);
}

/** Kick a byCode lookup for a courseName; returns the cached key or null.
 *  Unresolved names retry on the next mirror pass. */
export function courseKeyFor(courseName?: string): string | null {
  const it = window.iterra;
  const norm = normName(courseName);
  if (!norm || !it?.courses?.byCode) return null;
  if (courseKeyCache.has(norm)) return courseKeyCache.get(norm) ?? null;
  courseKeyCache.set(norm, null);
  void Promise.resolve(it.courses.byCode(courseName))
    .then((e: any) => {
      if (e?.key) {
        courseKeyCache.set(norm, e.key);
        scheduleMirror();
      } else {
        courseKeyCache.delete(norm);
      }
    })
    .catch(() => courseKeyCache.delete(norm));
  return null;
}

// ── entity builders (pure — contract-tested) ─────────────────────────────────

export function assessmentEntity(t: Test, scanCount: number, courseId?: string | null) {
  return {
    type: 'assessment',
    id: t.id,
    courseId: courseId ?? undefined,
    course: t.courseName?.trim() || undefined,
    title: t.name,
    sub: `${scanCount} marked`,
    url: `/apps/gradestack/?assessment=${encodeURIComponent(t.id)}`,
    data: {
      numQuestions: t.numQuestions,
      format: t.format,
      date: t.date,
      sections: t.sections?.length,
      instructorName: t.instructorName,
      courseName: t.courseName,
      weights: t.weights,
    },
  };
}

export function gradeEntity(scan: Scan, test: Test | undefined, courseId?: string | null) {
  return {
    type: 'grade',
    id: scan.id,
    courseId: courseId ?? undefined,
    course: test?.courseName?.trim() || undefined,
    title: test?.name ?? 'a sheet',
    sub: scan.studentName || undefined,
    url: `/apps/gradestack/scan?testId=${encodeURIComponent(scan.testId)}&scanId=${encodeURIComponent(scan.id)}`,
    data: {
      score: scan.rawScore,
      max: scan.maxScore,
      pct: scan.percentage,
      grade: scan.grade,
      needsReview: scan.needsReview || undefined,
      source: scan.source,
      pdfProvenance: scan.pdfProvenance,
      enteredAt: typeof scan.createdAt === 'number' ? new Date(scan.createdAt).toISOString() : undefined,
      testId: scan.testId,
      batchName: scan.batchName,
    },
  };
}

// ── canonical-store mirror ───────────────────────────────────────────────────

let lastMirror: Record<string, string> | null = null;
let lastScans: Record<string, { needsReview: boolean; pct: number | null }> | null = null;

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
   Removals retry until they land — an unreachable remove otherwise ghosts
   the entity in Search forever. */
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

const trusted = (x: Scan): boolean => x.percentage != null && !x.needsReview;

/** Full diff pass over the mark book. Baseline mirrors every entity but
 *  emits no events; later passes put changed entities, remove deleted keys,
 *  and emit grade.entered for sheets whose grade just became trusted.
 *  Mirror writes run inside the store's subscribe path — a throw must never
 *  reach the app's own set(). */
export function mirrorGradebook() {
  try {
    mirrorGradebookInner();
  } catch (e) {
    console.warn('iterra mirror failed:', e);
  }
}

function mirrorGradebookInner() {
  const it = window.iterra;
  if (!it?.store?.put) return;
  const { tests, scans } = useStore.getState();
  if (!useStore.persist?.hasHydrated?.() && !tests.length && !scans.length) return;

  const testById = new Map<string, Test>(tests.map((t) => [t.id, t]));
  const keyFor = (t?: Test) => (t?.courseName ? courseKeyFor(t.courseName) : null);
  const next: Record<string, string> = {};

  for (const t of tests) {
    const e = assessmentEntity(t, scans.filter((x) => x.testId === t.id).length, keyFor(t));
    next[`${APP}:assessment:${e.id}`] = JSON.stringify(e);
  }
  for (const x of scans) {
    const e = gradeEntity(x, testById.get(x.testId), keyFor(testById.get(x.testId)));
    next[`${APP}:grade:${e.id}`] = JSON.stringify(e);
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

  // grade.entered — a grade counts as "entered" when its score becomes
  // trusted: a fresh sheet marked clean, or a flagged sheet whose review
  // just cleared. Bulk-synced ids stay quiet like the ambient stirs.
  if (!baseline && lastScans) {
    const merged = useStore.getState()._mergedIds;
    for (const x of scans) {
      const prior = lastScans[x.id];
      const isNew = !prior;
      const cleared = prior ? prior.needsReview && trusted(x) : false;
      const entered = trusted(x) && (isNew ? !merged?.has(x.id) : cleared);
      if (!entered) continue;
      const t = testById.get(x.testId);
      emitEvent('grade.entered', {
        gradeId: x.id,
        courseId: keyFor(t) ?? undefined,
        course: t?.courseName || undefined,
        score: x.percentage,
        text: `grade entered: ${t?.name ?? 'a sheet'}`,
        url: `/apps/gradestack/scan?testId=${encodeURIComponent(x.testId)}&scanId=${encodeURIComponent(x.id)}`,
      });
    }
  }

  const states: typeof lastScans = {};
  for (const x of scans) states[x.id] = { needsReview: x.needsReview, pct: x.percentage };
  lastScans = states;
}

// ── workflow F — weights.import ─────────────────────────────────────────────

const stripIntakeParam = (id?: string) => {
  try {
    // integrated mode carries the query inside the hash: #/p/gradestack?intake=<id>
    const h = window.location.hash;
    const qi = h.indexOf("?");
    if (qi === -1) return;
    const q = new URLSearchParams(h.slice(qi + 1));
    if (id && q.get("intake") !== id) return;
    if (!q.has("intake")) return;
    q.delete("intake");
    const rest = q.toString();
    window.location.hash = h.slice(0, qi) + (rest ? "?" + rest : "");
  } catch {
    /* cosmetic only */
  }
};

/** Carry syllabus's category weights onto the matching gradestack course:
 *  read the registry entity, then stamp `weights` on every test whose
 *  courseName matches that course. Quiet {url:null} when there's nothing
 *  real to apply. */
export async function weightsImport(rec: any): Promise<{ url: string | null; toast?: string }> {
  const it = window.iterra;
  if (!it?.store?.get) return { url: null };
  const p = rec?.payload ?? {};
  const e = rec?.entity ?? {};

  /* courseId may be a canonical key (store.get hits), a bare code/local id,
     or arrive only as the sent entity's course fields — resolve all paths
     instead of failing a real course the student clearly named. */
  const rawCourseId = p.courseId ?? (e.type === 'course' ? (e.courseId ?? e.key ?? e.id) : e.courseId);
  const courseCode = p.course ?? (e.type === 'course' ? (e.data?.code ?? e.title) : e.course);
  const byCode = async (code?: string): Promise<any> => {
    if (typeof code !== 'string' || !code.trim() || !it.courses?.byCode) return null;
    return Promise.resolve(it.courses.byCode(code.trim())).catch(() => null);
  };
  let ent: any = null;
  if (rawCourseId) ent = await Promise.resolve(it.store.get(String(rawCourseId))).catch(() => null);
  if (!ent && rawCourseId) ent = await byCode(String(rawCourseId));
  if (!ent && courseCode) ent = await byCode(String(courseCode));
  const w = ent?.data?.categories ?? ent?.data?.weights;
  if (!w || typeof w !== 'object' || Array.isArray(w) || !Object.keys(w).length) {
    stripIntakeParam(rec?.id);
    return { url: null, toast: 'No category weights on that course to import' };
  }

  const names = new Set(
    [p.course, courseCode, ent?.data?.code, ent?.course, ent?.title]
      .filter((v: any) => typeof v === 'string' && v.trim())
      .map((v: string) => v.trim().toLowerCase()),
  );
  const targets = useStore
    .getState()
    .tests.filter((t) => t.courseName && names.has(normName(t.courseName)));

  stripIntakeParam(rec?.id);
  if (!targets.length) {
    return { url: null, toast: 'No GradeStack assessment is bound to that course yet' };
  }
  await Promise.all(
    targets.map((t) =>
      useStore
        .getState()
        .updateTest(t.id, { weights: { ...(w as Record<string, number>) } })
        .catch(() => {}),
    ),
  );
  return { url: `/apps/gradestack/?assessment=${encodeURIComponent(targets[0].id)}` };
}

// ── workflow G — test.create / grade.enter ──────────────────────────────────

const FORMATS = new Set<QuestionFormat>(['A-D', 'A-E', 'TF', 'A-D-M', 'A-E-M', 'SA']);

/** File a new assessment (Test) — "set up a quiz for Friday". Name is the
 *  only required field; everything else defaults like the app's own form. */
export async function testCreate(rec: any): Promise<{ url: string | null; toast?: string }> {
  const p = rec?.payload ?? {};
  const e = rec?.entity ?? {};
  const name = String(p.name ?? p.title ?? e.title ?? '').trim().slice(0, 140);
  if (!name) return { url: null, toast: 'test.create needs a name — nothing filed' };
  const numQuestions = Math.max(0, Math.round(Number(p.numQuestions ?? p.questions)) || 0);
  const format = (FORMATS.has(p.format) ? p.format : 'A-D') as QuestionFormat;
  const courseName = [p.courseName, p.course, e.course]
    .find((v: any) => typeof v === 'string' && v.trim())
    ?.trim();
  const instructorName = typeof p.instructorName === 'string' && p.instructorName.trim() ? p.instructorName.trim() : undefined;
  const t = await useStore.getState().addTest({
    name,
    numQuestions,
    format,
    includeStudentId: p.includeStudentId === true,
    ...(courseName ? { courseName } : {}),
    ...(instructorName ? { instructorName } : {}),
  });
  return {
    url: `/apps/gradestack/?assessment=${encodeURIComponent(t.id)}`,
    toast: `“${name}” — assessment filed`,
  };
}

/** Record a score against an existing assessment — "Ben got 18/20 on the
 *  Bio quiz". Resolves the test by id (payload.testId or an assessment
 *  entity) or by name (exact, then substring — newest first since tests
 *  prepend). Computes pct + letter against the store's grading scale and
 *  files a clean (unflagged) scan. */
export async function gradeEnter(rec: any): Promise<{ url: string | null; toast?: string }> {
  const p = rec?.payload ?? {};
  const e = rec?.entity ?? {};
  const st = useStore.getState();

  let test: Test | undefined;
  const tid = typeof p.testId === 'string' ? p.testId : e.type === 'assessment' && typeof e.id === 'string' ? e.id : undefined;
  if (tid) test = st.tests.find((t) => t.id === tid);
  if (!test) {
    const want = String(p.testName ?? p.testTitle ?? p.title ?? (e.type === 'assessment' ? e.title : '') ?? '')
      .trim()
      .toLowerCase();
    if (want) {
      test =
        st.tests.find((t) => t.name.toLowerCase() === want) ??
        st.tests.find((t) => t.name.toLowerCase().includes(want));
    }
  }
  if (!test) {
    return { url: null, toast: 'grade.enter needs a testId or the assessment’s name — nothing marked' };
  }

  const rawScore = Number(p.rawScore ?? p.score ?? p.correct);
  if (!Number.isFinite(rawScore) || rawScore < 0) {
    return { url: null, toast: 'grade.enter needs a numeric score — nothing marked' };
  }
  const maxScore = Math.max(
    1,
    Math.round(Number(p.maxScore ?? p.outOf ?? test.numQuestions) || test.numQuestions || 1),
  );
  const percentage = Math.round((rawScore / maxScore) * 100);
  const grade = letterFor(percentage, st.gradingScale);
  const studentName =
    String(p.studentName ?? p.student ?? p.name ?? (e.type === 'grade' ? e.sub : '') ?? '')
      .trim()
      .slice(0, 80) || 'sheet';
  const studentId = typeof p.studentId === 'string' ? p.studentId.trim().slice(0, 40) : '';

  await st.addScan({
    testId: test.id,
    studentId,
    studentName,
    rawScore,
    maxScore,
    percentage,
    grade,
    needsReview: false,
  });
  return {
    url: `/apps/gradestack/?assessment=${encodeURIComponent(test.id)}`,
    toast: `“${studentName}” — ${rawScore}/${maxScore} (${percentage}%, ${grade}) on ${test.name}`,
  };
}

// ── workflow D tail — logged minutes beside a grade ─────────────────────────

const entityMinutes = (e: any): number => {
  const d = e?.data ?? {};
  const v = d.minutes ?? d.actualMinutes ?? d.durationMin ?? d.loggedMinutes;
  return typeof v === 'number' && v > 0 ? v : 0;
};

/** Total timer minutes logged against this test's course, or null while
 *  unresolved/zero — renders subdued microcopy only when there's a number.
 *  Refreshes on store writes and a slow tick (the registry may land late). */
export function useCourseLoggedMinutes(courseName?: string): number | null {
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    const it = window.iterra;
    if (!it?.store?.list || !normName(courseName)) {
      setMinutes(null);
      return;
    }
    let alive = true;
    let inflight = false;
    const pull = async () => {
      if (inflight) return;
      inflight = true;
      try {
        const key = courseKeyFor(courseName);
        if (!key) {
          if (alive) setMinutes(null);
          return;
        }
        const rows: any[] = await Promise.resolve(
          it.store.list({ type: 'session', courseId: key }),
        ).catch(() => []);
        const sum = rows.reduce((acc, e) => acc + entityMinutes(e), 0);
        if (alive) setMinutes(sum > 0 ? sum : null);
      } finally {
        inflight = false;
      }
    };
    void pull();
    let unsub: (() => void) | undefined;
    try {
      unsub = it.store.subscribe?.(() => void pull());
    } catch {
      /* subscribe is best-effort */
    }
    const iv = setInterval(() => void pull(), 30_000);
    return () => {
      alive = false;
      unsub?.();
      clearInterval(iv);
    };
  }, [courseName]);
  return minutes;
}

/** '2h 05m' / '45m' — the mark book's microcopy shape. */
export function fmtLoggedMinutes(min: number): string {
  const m = Math.round(min);
  if (m >= 60) return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
  return `${m}m`;
}

// ── workflow A tail — due cards beside an assessment row ────────────────────

/** Cards due for this course — the cardfile mirrors each card with
 *  data.dueAt = 0 while due and null once mastered, so a numeric dueAt at or
 *  under now is the due check. Matches the resolved registry key first and
 *  falls back to the course label for decks bound before resolution.
 *  Returns null until the store answers so rows only render a real count. */
export function useDueCardCount(courseName?: string): number | null {
  const [due, setDue] = useState<number | null>(null);
  useEffect(() => {
    const it = window.iterra;
    const want = normName(courseName);
    if (!it?.store?.list || !want) {
      setDue(null);
      return;
    }
    let alive = true;
    let inflight = false;
    const pull = async () => {
      if (inflight) return;
      inflight = true;
      try {
        const key = courseKeyFor(courseName);
        const rows: any[] = await Promise.resolve(
          it.store.list({ app: 'flashcards', type: 'card' }),
        ).catch(() => []);
        const now = Date.now();
        const n = rows.filter((e) => {
          const d = e?.data?.dueAt;
          if (typeof d !== 'number' || d > now) return false;
          return (key ? e.courseId === key : false) || normName(e?.course) === want;
        }).length;
        if (alive) setDue(n);
      } finally {
        inflight = false;
      }
    };
    void pull();
    let unsub: (() => void) | undefined;
    try {
      unsub = it.store.subscribe?.(() => void pull());
    } catch {
      /* subscribe is best-effort */
    }
    const iv = setInterval(() => void pull(), 30_000);
    return () => {
      alive = false;
      unsub?.();
      clearInterval(iv);
    };
  }, [courseName]);
  return due;
}

/** Where "from the folio →" lands: the shell's course dossier when the
 *  courseName resolves to a real registry course, else the folio's door. */
export async function folioUrlFor(courseName?: string): Promise<string> {
  const it = window.iterra;
  try {
    if (it?.courses?.byCode && normName(courseName)) {
      const ent = await Promise.resolve(it.courses.byCode(courseName));
      const code = ent?.data?.code ?? ent?.course;
      if (code) return `#/c/${encodeURIComponent(String(code))}`;
    }
  } catch {
    /* resolution is best-effort */
  }
  return '/apps/syllabus/';
}

// ── registration ─────────────────────────────────────────────────────────────

let registered = false;

export function registerAdapter() {
  if (registered) return;
  const it = window.iterra;
  if (!it?.adapter) return;
  registered = true;

  useStore.subscribe(mirrorGradebook);
  mirrorGradebook();
  useStore.persist?.onFinishHydration?.(mirrorGradebook);

  it.adapter({
    name: APP,
    title: 'GradeStack',
    intakes: {
      'weights.import': (rec: any) => weightsImport(rec),
      'test.create': (rec: any) => testCreate(rec),
      'grade.enter': (rec: any) => gradeEnter(rec),
    },
    wake: () => mirrorGradebook(),
  });
}

registerAdapter();
