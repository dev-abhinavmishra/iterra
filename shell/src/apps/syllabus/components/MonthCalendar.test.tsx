// @vitest-environment jsdom
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { MonthCalendar } from './MonthCalendar';
import { useFolio } from '../store';
import { isoAtTime } from '../lib/utils';
import type { Commitment, Course, WorkBlock } from '../lib/types';

it('keeps a crowded day compact and exposes every item for inspection', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const before = useFolio.getState();
  const course = { id: 'course', termId: 'term', code: 'BIO', color: 'hunter', archived: false } as Course;
  const commitments = Object.fromEntries(Array.from({ length: 12 }, (_, n) => {
    const id = `item-${n}`;
    return [id, { id, courseId: 'course', title: `Assignment ${n}`, status: 'open', dueAt: isoAtTime('2028-02-29', '12:00') } as Commitment];
  }));
  act(() => { useFolio.setState({ activeTermId: 'term', courses: { course }, commitments, blocks: {} }); });
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); const inspect = vi.fn();
  function Harness() { const [date, setDate] = useState('2028-02-01'); return <MonthCalendar anchor={date} onAnchorChange={setDate} onInspect={inspect} today="2028-02-10" navigation />; }
  try {
    act(() => root.render(<Harness />));
    const day = [...host.querySelectorAll<HTMLButtonElement>('.syl-month-day')].find(button => button.getAttribute('aria-label')?.includes('12 items'))!;
    expect(day).toBeTruthy();
    expect(day.querySelectorAll('.syl-month-item')).toHaveLength(2);
    expect(day.textContent).toContain('+10 more');
    act(() => day.click());
    expect(host.querySelectorAll('.syl-month-events li')).toHaveLength(12);
    act(() => host.querySelector<HTMLButtonElement>('.syl-month-events button')!.click());
    expect(inspect).toHaveBeenCalledWith('item-0');
    act(() => host.querySelector<HTMLButtonElement>('.syl-month-now')!.click());
    expect(host.querySelector('.syl-month-day[aria-pressed="true"]')?.getAttribute('aria-current')).toBe('date');
  } finally {
    act(() => root.unmount()); host.remove(); act(() => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});

it('opens the calendar in month mode and carries the selected day into week mode', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const before = useFolio.getState();
  const course = { id: 'course', termId: 'term', code: 'BIO', color: 'hunter', archived: false } as Course;
  act(() => { useFolio.setState({ activeTermId: 'term', courses: { course }, commitments: {}, blocks: {} }); });
  const { CalendarView } = await import('../views/CalendarView');
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  try {
    act(() => root.render(<CalendarView onInspect={() => {}} today="2028-02-10" />));
    const month = [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(tab => tab.textContent === 'month')!;
    expect(month.getAttribute('aria-selected')).toBe('true');
    const date = [...host.querySelectorAll<HTMLButtonElement>('.syl-month-day')].find(button => button.getAttribute('aria-label')?.includes('February 29, 2028'))!;
    act(() => date.click());
    const week = [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(tab => tab.textContent === 'week')!;
    act(() => week.click());
    expect(host.textContent).toContain('Week of FEB 28');
  } finally {
    act(() => root.unmount()); host.remove(); act(() => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});


it('moves a selected week-view study block to a date in the month view', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const before = useFolio.getState();
  const course = { id:'course', termId:'term', code:'BIO', color:'hunter', archived:false } as Course;
  const commitment = { id:'due', courseId:'course', title:'Review cells', status:'open', dueAt:isoAtTime('2028-02-29','12:00') } as Commitment;
  const block = { id:'block', commitmentId:'due', plannedDate:'2028-02-10', plannedStart:'09:00', plannedMinutes:30, state:'planned' } as WorkBlock;
  act(() => { useFolio.setState({ activeTermId:'term', courses:{ course }, commitments:{ due:commitment }, blocks:{ block } }); });
  const { CalendarView } = await import('../views/CalendarView');
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  try {
    act(() => root.render(<CalendarView onInspect={() => {}} today="2028-02-10" />));
    const getTab = (name: string) => [...host.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(tab => tab.textContent === name)!;
    act(() => getTab('week').click());
    const slip = [...host.querySelectorAll<HTMLButtonElement>('button')].find(button => button.getAttribute('aria-label')?.includes('Press left or right'))!;
    expect(slip).toBeTruthy();
    act(() => slip.click());
    act(() => getTab('month').click());
    const date = [...host.querySelectorAll<HTMLButtonElement>('.syl-month-day')].find(button => button.getAttribute('aria-label')?.includes('February 29, 2028'))!;
    expect(date.getAttribute('aria-label')).toContain('Move selected study block');
    act(() => date.click());
    expect(useFolio.getState().blocks.block.plannedDate).toBe('2028-02-29');
  } finally {
    act(() => root.unmount()); host.remove(); act(() => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});
