/* iterra adapter — boxed's one door to the canonical store.
   Contract: docs/ADAPTER.md.

   What this does:
   • mirrors the board's tasks and time blocks into iterra.store as
     'boxed:task:<date>:<id>' / 'boxed:block:<date>:<id>' entities — diff-aware,
     so a burst of captures lands as one put per changed entity
   • answers 'task.add' intakes — any sibling surface (palette send-to,
     dossier action, another app's command) can file work into the dump
   • resolves a planning-filed task's syllabus commitment for course linkage
   • republishes on wake (keep-alive frames miss ticks while hidden) */

import { EMPTY_BOARD, board, currentBoard, isDateKey, minutesOf, timeAt, todayKey, type Board, type Task } from './store';
import type { StoreEntity } from '../../hub';

declare const window: any;

const hub = () => (typeof window !== 'undefined' ? window.iterra : undefined);

/* ── entity shapes ─────────────────────────────────────────────────────── */

const placeUrl = (date: string, blockId?: string) =>
  `/apps/boxed/?${new URLSearchParams({ date, ...(blockId ? { focusBlock: blockId } : {}) })}`;

function taskEntity(date: string, t: Task, course?: { course?: string; courseId?: string; topic?: string }): Record<string, unknown> {
  return {
    app: 'boxed',
    type: 'task',
    id: `${date}:${t.id}`,
    title: t.title,
    sub: [
      t.zone === 'top' ? 'top item' : 'brain dump',
      t.estimateMin ? `${t.estimateMin}m` : '',
      date === todayKey() ? 'today' : date,
    ]
      .filter(Boolean)
      .join(' · '),
    course: t.course ?? course?.course,
    courseId: t.courseId ?? course?.courseId,
    topic: t.topic ?? course?.topic,
    url: placeUrl(date),
    createdAt: t.createdAt,
    data: {
      date,
      zone: t.zone,
      ...(t.estimateMin ? { estimateMin: t.estimateMin } : {}),
      ...(t.commitmentId ? { commitmentId: t.commitmentId } : {}),
      ...(t.rhythmRoutineId ? { rhythmRoutineId: t.rhythmRoutineId, rhythmValue: t.rhythmValue } : {}),
      ...(t.origin ? { origin: t.origin } : {}),
    },
  };
}

function blockEntity(
  date: string,
  blk: { id: string; taskId: string; start: string; end: string; status: string },
  t: Task | undefined,
  course?: { course?: string; courseId?: string; topic?: string },
): Record<string, unknown> {
  return {
    app: 'boxed',
    type: 'block',
    id: `${date}:${blk.id}`,
    title: t?.title ?? 'Time box',
    sub: `${blk.start}–${blk.end} · ${blk.status}`,
    course: t?.course ?? course?.course,
    courseId: t?.courseId ?? course?.courseId,
    topic: t?.topic ?? course?.topic,
    url: placeUrl(date, blk.id),
    data: {
      date,
      taskId: blk.taskId,
      start: blk.start,
      end: blk.end,
      status: blk.status,
      startMin: minutesOf(blk.start),
      durationMin: minutesOf(blk.end) - minutesOf(blk.start),
    },
  };
}

/* ── registered adapter ────────────────────────────────────────────────── */

let registered = false;

export function registerAdapter() {
  const it = hub();
  if (!it?.adapter || !it?.store || registered) return;
  registered = true;

  /* ── incremental mirror: published wire-shape per key + a removal set ── */
  const published = new Map<string, string>();
  const failed = new Map<string, string>();
  const removed = new Set<string>();
  let drainP: Promise<void> = Promise.resolve();
  let drainScheduled = false;

  /* commitment → course linkage, resolved lazily through the canonical store
     (the commitment's own courseId IS the canonical key — never fabricated) */
  const courseCache = new Map<string, Promise<{ course?: string; courseId?: string; topic?: string } | undefined>>();
  const courseFor = (t: Task): Promise<{ course?: string; courseId?: string; topic?: string } | undefined> => {
    if (t.courseId || t.course) return Promise.resolve({ course: t.course, courseId: t.courseId, topic: t.topic });
    if (!t.commitmentId) return Promise.resolve(undefined);
    if (!courseCache.has(t.commitmentId)) {
      courseCache.set(
        t.commitmentId,
        Promise.resolve(it.store.get(`syllabus:commitment:${t.commitmentId}`))
          .then((ent: StoreEntity | null) =>
            ent
              ? { course: ent.course, courseId: ent.courseId, topic: ent.topic }
              : undefined,
          )
          .catch(() => undefined),
      );
    }
    return courseCache.get(t.commitmentId)!;
  };

  const currentEntities = async (): Promise<Map<string, Record<string, unknown>>> => {
    const s = board.getState();
    const out = new Map<string, Record<string, unknown>>();
    for (const [date, b] of Object.entries(s.days)) {
      for (const id of [...b.topOrder, ...b.dumpOrder]) {
        const t = b.tasks[id];
        if (!t) continue;
        out.set(`boxed:task:${date}:${t.id}`, taskEntity(date, t, await courseFor(t)));
      }
      for (const blk of Object.values(b.blocks)) {
        const t = b.tasks[blk.taskId];
        if (!t) continue;
        out.set(`boxed:block:${date}:${blk.id}`, blockEntity(date, blk, t, await courseFor(t)));
      }
    }
    return out;
  };

  const queueDrain = () => {
    if (drainScheduled) return;
    drainScheduled = true;
    drainP = drainP
      .then(drain)
      .catch(() => {})
      .finally(() => {
        drainScheduled = false;
      });
  };

  async function drain(): Promise<void> {
    const current = await currentEntities();
    for (const key of [...removed]) {
      removed.delete(key);
      if (published.delete(key)) {
        const ok = await it.store.remove(key).then(() => true).catch(() => false);
        if (!ok) {
          published.set(key, '');
          removed.add(key);
        }
      }
    }
    for (const [key, ent] of current) {
      const j = JSON.stringify(ent);
      removed.delete(key);
      if (published.get(key) !== j && failed.get(key) !== j) {
        const res = await it.store.put(ent).catch(() => null);
        if (res && (res as { ok?: boolean }).ok !== false) {
          published.set(key, j);
          failed.delete(key);
        } else {
          failed.set(key, j);
        }
      }
    }
    for (const key of [...published.keys()]) {
      if (!current.has(key)) {
        published.delete(key);
        removed.add(key);
      }
    }
    for (const key of [...failed.keys()]) {
      if (!current.has(key)) failed.delete(key);
    }
  }

  board.subscribe(queueDrain);
  const linkSentTask = (rec: any, source: 'planning' | 'rhythm') => {
    const p = rec?.payload ?? {};
    const match = /^boxed:task:(\d{4}-\d{2}-\d{2}):(.+)$/.exec(String(p.sourceTaskKey ?? ''));
    if (!match) return;
    const [date, taskId] = match.slice(1);
    if (!board.getState().days[date]?.tasks[taskId]) return;
    if (source === 'planning' && typeof p.commitmentId === 'string') board.linkTaskSource(date, taskId, { commitmentId: p.commitmentId });
    if (source === 'rhythm' && typeof p.routineId === 'string') {
      const value = Number(p.perDay);
      board.linkTaskSource(date, taskId, { rhythmRoutineId: p.routineId, rhythmValue: Number.isFinite(value) && value > 0 ? value : 1 });
    }
  };
  it.events?.on?.('commitment.planned', (rec: any) => linkSentTask(rec, 'planning'));
  it.events?.on?.('routine.planned', (rec: any) => linkSentTask(rec, 'rhythm'));
  queueDrain();

  /* ── intakes ── */

  /* task entity ids are '<date>:<taskId>' — a send may carry the composite
     on entity.id, a bare taskId in payload.taskId, or just a title to find */
  const taskRef = (rec: any): { date?: string; taskId?: string } => {
    const p = rec?.payload ?? {};
    const e = rec?.entity ?? {};
    let date = isDateKey(p.date) ? p.date : isDateKey(e.data?.date) ? e.data.date : undefined;
    const raw = typeof p.taskId === 'string' ? p.taskId : e.type === 'task' ? e.id : undefined;
    const m = typeof raw === 'string' ? /^(\d{4}-\d{2}-\d{2}):(.+)$/.exec(raw) : null;
    const taskId = m ? m[2] : typeof raw === 'string' && raw ? raw : undefined;
    if (m) date = date ?? m[1];
    return { date, taskId };
  };
  const findTask = (date: string, taskId?: string, title?: string) => {
    const b = board.getState().days[date] || EMPTY_BOARD;
    if (taskId && b.tasks[taskId]) return { board: b, task: b.tasks[taskId], id: taskId };
    const t = typeof title === 'string' ? title.trim().toLowerCase() : '';
    if (t) {
      for (const id of [...b.topOrder, ...b.dumpOrder]) {
        const task = b.tasks[id];
        if (task && task.title.toLowerCase() === t) return { board: b, task, id };
      }
    }
    return null;
  };

  it.adapter({
    name: 'boxed',
    title: 'Boxed',
    summary: () => {
      const s = board.getState();
      const b = currentBoard(s);
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const blocks = Object.values(b.blocks).filter((blk) => b.tasks[blk.taskId]);
      const active = blocks.find(
        (blk) =>
          minutesOf(blk.start) <= nowMin &&
          minutesOf(blk.end) > nowMin &&
          blk.status !== 'done' &&
          blk.status !== 'skipped' &&
          blk.status !== 'missed',
      );
      return {
        top: b.topOrder.filter((id) => b.tasks[id]).length,
        scheduled: blocks.length,
        active: active ? (b.tasks[active.taskId]?.title ?? null) : null,
      };
    },
    intakes: {
      /* {title, estimateMin?, zone?, date?, course?, courseId?, topic?} —
         entity fields stand in when the payload is bare (the palette's
         send-to ships {to,action,entity} only). Files into the dump;
         zone:'top' files straight into priorities. Redelivery dedupes on
         the intake id via task.origin. */
      'task.add': async (rec: any) => {
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const e = rec?.entity ?? {};
        const title = String(p.title ?? e.title ?? '').trim();
        if (!title) return { url: null, toast: 'task.add needs a title — nothing captured' };
        const date = isDateKey(p.date) ? p.date : todayKey();
        /* already filed by an earlier delivery of this same record? */
        const dupe = Object.values(board.getState().days).some((b: Board) =>
          Object.values(b.tasks).some((t) => t.origin === rec?.id),
        );
        if (dupe) {
          return { url: placeUrl(date), navigate: false, toast: `“${title}” — already on the board` };
        }
        const rhythmRoutineId = typeof p.rhythmRoutineId === 'string' ? p.rhythmRoutineId : e.app === 'rhythm' && e.type === 'routine' && typeof e.id === 'string' ? e.id : undefined;
        const routineDays = Array.isArray(e.data?.days) ? e.data.days.length || 7 : 7;
        const routineTarget = Number(e.data?.perDay) > 0 ? Number(e.data.perDay) : Math.max(1, Math.ceil((Number(e.data?.perWeek) || 1) / routineDays));
        const loggedToday = e.data?.checkInDate === date ? Math.max(0, Number(e.data?.todayValue) || 0) : 0;
        const rhythmValue = typeof p.rhythmValue === 'number' ? p.rhythmValue : e.data?.measure === 'check' ? 1 : Math.max(1, routineTarget - loggedToday);
        const estimate = Number(p.estimateMin ?? e.data?.estimateMin ?? e.data?.estimatedMinutes ?? (e.data?.measure === 'duration' ? rhythmValue : undefined));
        const zone = p.zone === 'top' || e.data?.zone === 'top' ? 'top' : 'dump';
        const { ids } = board.addTasks(
          [
            {
              title,
              zone,
              origin: typeof rec?.id === 'string' ? rec.id : undefined,
              estimateMin: Number.isFinite(estimate) && estimate > 0 ? Math.round(estimate) : undefined,
              course: typeof p.course === 'string' ? p.course : e.course,
              courseId: typeof p.courseId === 'string' ? p.courseId : e.courseId,
              topic: typeof p.topic === 'string' ? p.topic : e.topic,
              commitmentId: typeof p.commitmentId === 'string' ? p.commitmentId : e.app === 'syllabus' && e.type === 'commitment' && typeof e.id === 'string' ? e.id : undefined,
              rhythmRoutineId,
              ...(rhythmRoutineId ? { rhythmValue } : {}),
            },
          ],
          date,
        );
        if (!ids.length) return { url: null, toast: `“${title}” — already on the board` };
        return {
          url: placeUrl(date),
          toast: `“${title}” — in the ${zone === 'top' ? 'top items' : 'brain dump'}`,
        };
      },
      /* {taskId?, title?, date?} → strike a task off the board. Entity ids
         arrive as '<date>:<taskId>'; payload.taskId may be bare or carry
         the same composite. Destructive — the agent's confirm gate holds
         it for approval. */
      'task.remove': async (rec: any) => {
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const ref = taskRef(rec);
        const date = ref.date ?? todayKey();
        const title = typeof p.title === 'string' ? p.title
          : typeof rec?.entity?.title === 'string' ? rec.entity.title : undefined;
        const hit = findTask(date, ref.taskId, title);
        if (!hit) return { url: null, toast: 'that task isn’t on the board' };
        board.removeTask(hit.id, date);
        return { url: placeUrl(date), navigate: false, toast: `“${hit.task.title}” — deleted` };
      },
      /* {taskId?, title?, zone?: 'top'|'dump', date?} → move between the
         brain dump and top items — "make that a priority". */
      'task.promote': async (rec: any) => {
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const ref = taskRef(rec);
        const date = ref.date ?? todayKey();
        const hit = findTask(date, ref.taskId, typeof p.title === 'string' ? p.title : undefined);
        if (!hit) return { url: null, toast: 'that task isn’t on the board' };
        const zone = p.zone === 'dump' ? 'dump' : 'top';
        if (hit.task.zone === zone) {
          return { url: placeUrl(date), navigate: false, toast: `“${hit.task.title}” — already there` };
        }
        board.moveTask(hit.id, zone, undefined, date);
        return {
          url: placeUrl(date),
          navigate: false,
          toast: `“${hit.task.title}” — ${zone === 'top' ? 'moved to top items' : 'moved to the dump'}`,
        };
      },
      /* {taskId?|title?, date?, start?: 'HH:MM', minutes?} → put a time box
         on the day — "block 45m for my essay at 4". An unknown title files
         the task first, then schedules it. scheduleTask falls forward to
         the next free slot when the asked time collides. */
      'task.schedule': async (rec: any) => {
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const ref = taskRef(rec);
        const date = ref.date ?? todayKey();
        const title = typeof p.title === 'string' ? p.title.trim() : '';
        let hit = findTask(date, ref.taskId, title || undefined);
        if (!hit && title) {
          const estimate = Number(p.estimateMin ?? p.minutes);
          const { ids } = board.addTasks(
            [{
              title,
              zone: p.zone === 'top' ? 'top' : 'dump',
              estimateMin: Number.isFinite(estimate) && estimate > 0 ? Math.round(estimate) : undefined,
              course: typeof p.course === 'string' ? p.course : undefined,
              courseId: typeof p.courseId === 'string' ? p.courseId : undefined,
              topic: typeof p.topic === 'string' ? p.topic : undefined,
            }],
            date,
          );
          if (ids[0]) hit = findTask(date, ids[0]);
        }
        if (!hit) return { url: null, toast: 'task.schedule needs a taskId or a title' };
        const st = board.getState();
        const startMin = /^\d{2}:\d{2}$/.test(String(p.start || ''))
          ? minutesOf(String(p.start))
          : Math.max(st.dayStart * 60, 9 * 60);
        const duration = Math.min(240, Math.max(15, Math.round(Number(p.minutes ?? hit.task.estimateMin ?? 30) || 30)));
        const res = board.scheduleTask(hit.id, startMin, duration, { date });
        if (!res.ok) {
          return { url: placeUrl(date), navigate: false, toast: `No free ${duration}m slot on ${date} — day is full` };
        }
        const blk = Object.values((board.getState().days[date] || EMPTY_BOARD).blocks)
          .find((b) => b.taskId === hit!.id);
        return {
          url: placeUrl(date, blk?.id),
          toast: res.adjusted ? `“${hit.task.title}” — ${res.label?.toLowerCase() ?? 'scheduled'}` : `“${hit.task.title}” — boxed ${timeAt(res.start ?? startMin)}`,
        };
      },
      /* {taskId?|title?, date?} → stamp a boxed task done where it sits —
         the agent's "mark the essay done". Done-ness lives on the day's
         block, so a task with no time box can't be marked done — it can
         only be removed or promoted. Confirm-gated like commitment.done:
         marking work done is a ledger event. */
      'task.done': async (rec: any) => {
        const p = (rec?.payload ?? {}) as Record<string, any>;
        const ref = taskRef(rec);
        const date = ref.date ?? todayKey();
        const e = rec?.entity ?? {};
        const hit = findTask(
          date,
          ref.taskId,
          typeof p.title === 'string' ? p.title : e.type === 'task' ? e.title : undefined,
        );
        if (!hit) return { url: null, toast: 'that task isn’t on the board' };
        const b = board.getState().days[date] || EMPTY_BOARD;
        const blk = Object.values(b.blocks).find((x) => x.taskId === hit.id);
        if (!blk) {
          return { url: placeUrl(date), navigate: false, toast: `“${hit.task.title}” — not boxed today; schedule it or remove it` };
        }
        if (blk.status === 'done') {
          return { url: placeUrl(date, blk.id), navigate: false, toast: `“${hit.task.title}” — already done` };
        }
        board.updateBlock(blk.id, { status: 'done', actualEnd: Date.now() }, date);
        return { url: placeUrl(date, blk.id), navigate: false, toast: `“${hit.task.title}” — done` };
      },
    },
    /* keep-alive wake: re-diff the mirror — an external store.remove or a
       missed tick while hidden leaves `published` claiming writes that
       never landed */
    wake: () => queueDrain(),
  });
}

if (typeof window !== 'undefined') registerAdapter();
