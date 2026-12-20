import type { StoreEntity } from '../../hub';

export interface TimeRange { start: number; end: number }
type Priority = { id: string; estimateMin?: number };
type PlanningPriority = { id: string; title: string; course?: string; courseId?: string; due: number; estimateMin?: number };

const minuteOfDay = (time: string) => {
  const match = /^(\d{2}):([0-5]\d)$/.exec(time);
  if (!match || Number(match[1]) > 24 || (match[1] === '24' && match[2] !== '00')) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
};

export function planningForDay(entities: StoreEntity[], date: string) {
  const busy: TimeRange[] = [];
  const alreadyScheduled = new Set<string>();
  const archivedCourses = new Set(entities.filter(row =>
    row.app === 'syllabus' && row.type === 'course' && row.data?.archived === true).map(row => row.key));
  for (const row of entities) {
    const data = row.data;
    if (row.app !== 'syllabus' || row.type !== 'block' || data?.plannedDate !== date ||
        archivedCourses.has(row.courseId ?? '') || !['planned', 'in-progress'].includes(String(data.state))) continue;
    const start = typeof data.plannedStart === 'string' ? minuteOfDay(data.plannedStart) : NaN;
    const duration = data.plannedMinutes;
    if (!Number.isFinite(start) || start >= 1440 || typeof duration !== 'number' ||
        !Number.isFinite(duration) || duration <= 0) continue;
    busy.push({ start, end: Math.min(start + duration, 1440) });
    if (typeof data.commitmentId === 'string') alreadyScheduled.add(data.commitmentId);
  }
  const priorities: PlanningPriority[] = [];
  for (const row of entities) {
    const data = row.data;
    const title = row.title?.trim();
    if (row.app !== 'syllabus' || row.type !== 'commitment' || data?.status !== 'open' ||
        !title || alreadyScheduled.has(row.id) || archivedCourses.has(row.courseId ?? '')) continue;
    const due = typeof data.dueAt === 'string' ? Date.parse(data.dueAt) : Number(data.dueAt ?? NaN);
    const estimate = typeof data.estimatedMinutes === 'number' ? data.estimatedMinutes : 0;
    const logged = typeof data.loggedMinutes === 'number' && Number.isFinite(data.loggedMinutes) ? Math.max(0, data.loggedMinutes) : 0;
    const remaining = estimate - logged;
    const estimateMin = Number.isFinite(estimate) && estimate > 0
      ? Math.max(15, Math.min(120, Math.ceil(remaining / 15) * 15)) : undefined;
    priorities.push({ id: row.id, title, course: row.course, courseId: row.courseId, due, estimateMin });
  }
  priorities.sort((a, b) => (Number.isFinite(a.due) ? a.due : Infinity) - (Number.isFinite(b.due) ? b.due : Infinity) ||
    a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  return { busy, priorities };
}

export function rhythmForDay(entities: StoreEntity[], date: string) {
  const weekday = new Date(`${date}T12:00:00`).getDay();
  const completed = completedRhythmForDay(entities, date);
  const loggedValues = new Map<string, number>();
  for (const row of entities.filter(row => row.app === 'rhythm' && row.type === 'entry' && row.data?.day === date)) {
    const id = String(row.data?.routineId ?? '');
    const value = Number(row.data?.value ?? 1);
    if (id) loggedValues.set(id, (loggedValues.get(id) ?? 0) + (Number.isFinite(value) ? value : 1));
  }
  return entities.filter(row => {
    if (row.app !== 'rhythm' || row.type !== 'routine' || row.data?.status !== 'active' || completed.has(row.id)) return false;
    const days = Array.isArray(row.data.days) ? row.data.days.map(Number) : [];
    if (days.length && !days.includes(weekday)) return false;
    if (row.data.checkInDate === date && row.data.checkInPending === false) return false;
    return true;
  }).map(row => {
    const days = Array.isArray(row.data?.days) ? row.data.days : [];
    const perDay = Number(row.data?.perDay);
    const perWeek = Number(row.data?.perWeek);
    const target = Number.isFinite(perDay) && perDay > 0 ? perDay : Math.max(1, Math.ceil((Number.isFinite(perWeek) ? perWeek : 1) / (days.length || 7)));
    const measure = String(row.data?.measure ?? 'check');
    const remaining = measure === 'check' ? 1 : Math.max(1, target - (loggedValues.get(row.id) ?? 0));
    return {
      id: row.id,
      title: row.title?.trim() || 'Attendance routine',
      course: row.course,
      courseId: row.courseId,
      measure,
      unit: typeof row.data?.unit === 'string' ? row.data.unit : undefined,
      value: remaining,
    };
  });
}

export function completedRhythmForDay(entities: StoreEntity[], date: string) {
  const loggedValues = new Map<string, number>();
  const minimums = new Set<string>();
  for (const row of entities
    .filter(row => row.app === 'rhythm' && row.type === 'entry' && row.data?.day === date)
  ) {
    const id = String(row.data?.routineId ?? '');
    const value = Number(row.data?.value ?? 1);
    if (id) loggedValues.set(id, (loggedValues.get(id) ?? 0) + (Number.isFinite(value) ? value : 1));
    if (id && row.data?.kind === 'minimum') minimums.add(id);
  }
  const completed = new Set<string>();
  for (const row of entities) {
    if (row.app !== 'rhythm' || row.type !== 'routine' || row.data?.status !== 'active') continue;
    const measure = String(row.data.measure ?? 'check');
    const perDay = Number(row.data.perDay);
    const perWeek = Number(row.data.perWeek);
    const days = Array.isArray(row.data.days) ? row.data.days : [];
    const scheduledDays = days.length || 7;
    const target = Number.isFinite(perDay) && perDay > 0 ? perDay : Math.max(1, Math.ceil((Number.isFinite(perWeek) ? perWeek : 1) / scheduledDays));
    const logged = loggedValues.get(row.id) ?? 0;
    const reportedDone = row.data.checkInDate === date && row.data.todayDone === true;
    if (reportedDone || minimums.has(row.id) || (measure === 'check' ? logged > 0 : logged >= target)) completed.add(row.id);
  }
  return completed;
}

export function fitPriorities(priorities: Priority[], busy: TimeRange[], start: number, end: number) {
  const occupied = [...busy];
  const placements: (TimeRange & { taskId: string })[] = [];
  for (const task of priorities) {
    const duration = task.estimateMin && Number.isFinite(task.estimateMin) && task.estimateMin > 0
      ? task.estimateMin : 60;
    for (let at = Math.ceil(start / 15) * 15; at + duration <= end; at += 15) {
      if (occupied.some(slot => at < slot.end && at + duration > slot.start)) continue;
      const placement = { taskId: task.id, start: at, end: at + duration };
      occupied.push(placement);
      placements.push(placement);
      break;
    }
  }
  return placements;
}
