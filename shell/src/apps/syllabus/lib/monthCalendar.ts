import type { Commitment, Course, ISODate, WorkBlock } from './types';
import { addDaysISO, dueDateISO, fromISODate, weekStartISO } from './utils';

export interface MonthEvent {
  id: string;
  commitmentId: string;
  kind: 'due' | 'block';
  title: string;
  course: Course;
  time: string;
  state?: WorkBlock['state'];
}

export function shiftMonth(anchor: ISODate, amount: number): ISODate {
  const [year, month] = anchor.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));
  return date.toISOString().slice(0, 10);
}

export function monthDates(anchor: ISODate, weekStartsOn: 0 | 1): ISODate[] {
  const first = `${anchor.slice(0, 7)}-01`;
  const start = weekStartISO(first, weekStartsOn);
  const nextMonth = shiftMonth(first, 1);
  const dates: ISODate[] = [];
  for (let day = start; day < nextMonth || dates.length % 7 !== 0; day = addDaysISO(day, 1)) dates.push(day);
  return dates;
}

export function monthLabel(anchor: ISODate): string {
  return fromISODate(`${anchor.slice(0, 7)}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function calendarEvents(courses: Course[], commitments: Record<string, Commitment>, blocks: Record<string, WorkBlock>): Map<ISODate, MonthEvent[]> {
  const byCourse = new Map(courses.filter(course => !course.archived).map(course => [course.id, course]));
  const byDay = new Map<ISODate, MonthEvent[]>();
  const add = (date: ISODate, event: MonthEvent) => { const day = byDay.get(date) ?? []; day.push(event); byDay.set(date, day); };
  for (const item of Object.values(commitments)) {
    const course = byCourse.get(item.courseId);
    if (course && item.status === 'open') add(dueDateISO(item.dueAt), { id: item.id, commitmentId: item.id, kind: 'due', title: item.title, course, time: item.dueAt });
  }
  for (const block of Object.values(blocks)) {
    const item = commitments[block.commitmentId];
    const course = item && byCourse.get(item.courseId);
    if (course) add(block.plannedDate, { id: block.id, commitmentId: item.id, kind: 'block', title: block.label || item.title, course, time: block.plannedStart, state: block.state });
  }
  for (const day of byDay.values()) day.sort((a, b) => a.kind === b.kind ? a.time.localeCompare(b.time) || a.title.localeCompare(b.title) : a.kind === 'due' ? -1 : 1);
  return byDay;
}
