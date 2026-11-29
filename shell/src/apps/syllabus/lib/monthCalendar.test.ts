import { describe, expect, it } from 'vitest';
import { calendarEvents, monthDates, shiftMonth } from './monthCalendar';
import { isoAtTime } from './utils';
import type { Commitment, Course, WorkBlock } from './types';

const course = { id: 'active', code: 'BIO', color: 'hunter', archived: false } as Course;
const archived = { id: 'archived', code: 'OLD', color: 'navy', archived: true } as Course;
const item = (id: string, courseId = 'active', status: Commitment['status'] = 'open') => ({ id, courseId, title: id, status, dueAt: isoAtTime('2028-02-29', '23:30') } as Commitment);

describe('monthly calendar', () => {
  it('builds complete weeks using the selected week start and includes leap day', () => {
    const mon = monthDates('2028-02-20', 1);
    expect(mon[0]).toBe('2028-01-31');
    expect(mon.at(-1)).toBe('2028-03-05');
    expect(mon).toContain('2028-02-29');
    const sun = monthDates('2028-02-20', 0);
    expect(sun[0]).toBe('2028-01-30');
    expect(sun.at(-1)).toBe('2028-03-04');
    expect(sun.length % 7).toBe(0);
  });
  it('navigates calendar months across short months and years', () => {
    expect(shiftMonth('2027-01-31', 1)).toBe('2027-02-01');
    expect(shiftMonth('2027-01-31', -1)).toBe('2026-12-01');
  });
  it('groups every due item and study block while excluding other or archived courses', () => {
    const commitments = Object.fromEntries([item('due'), item('done', 'active', 'done'), item('old', 'archived'), item('other', 'elsewhere')].map(c => [c.id, c]));
    const blocks = { block: { id: 'block', commitmentId: 'due', plannedDate: '2028-02-29', plannedStart: '09:00', state: 'planned' } as WorkBlock, old: { id: 'old-block', commitmentId: 'old', plannedDate: '2028-02-29', plannedStart: '10:00', state: 'planned' } as WorkBlock };
    const events = calendarEvents([course, archived], commitments, blocks).get('2028-02-29')!;
    expect(events.map(event => [event.kind, event.commitmentId])).toEqual([['due', 'due'], ['block', 'due']]);
  });
});
