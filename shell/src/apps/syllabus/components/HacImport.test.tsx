// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useFolio } from '../store';
import { HacImport } from './HacImport';

it('lets a report be matched to a course from another Planning term', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const before = useFolio.getState();
  const course = { id: 'older-course', termId: 'older', code: 'MATH', name: 'Math', color: 'navy' as const, archived: false, createdAt: '' };
  act(() => { useFolio.setState({ activeTermId: 'current', terms: {
    current: { id: 'current', name: 'Current', startDate: '', endDate: '', timezone: 'UTC', createdAt: '' },
    older: { id: 'older', name: 'Previous semester', startDate: '', endDate: '', timezone: 'UTC', createdAt: '' },
  }, courses: { [course.id]: course }, commitments: {} }); });
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    act(() => root.render(<HacImport />));
    act(() => host.querySelector<HTMLButtonElement>('button')!.click());
    const textarea = host.querySelector('textarea')!;
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    act(() => { setValue.call(textarea, '1234 - 1 Math (Last Updated: 11/20/2026) AVG 99\n11/02/2026\t\tQuiz\tFormative\t95\t100\n11/03/2026\t\tExam\tSummative\t80\t100\t2\t160\t200'); textarea.dispatchEvent(new Event('input', { bubbles: true })); });
    const review = [...host.querySelectorAll('button')].find(button => button.textContent === 'Review pasted grades')!;
    act(() => review.click());
    const selects = host.querySelectorAll('select');
    expect(selects).toHaveLength(3);
    expect(selects[2].textContent).toContain('Previous semester');
    act(() => { selects[2].value = 'older-course'; selects[2].dispatchEvent(new Event('change', { bubbles: true })); });
    expect(selects[2].value).toBe('older-course');
    expect(host.textContent).toContain('saved to the course’s existing Planning term');
    act(() => { selects[1].value = '1'; selects[1].dispatchEvent(new Event('change', { bubbles: true })); });
    const submit = [...host.querySelectorAll('button')].find(button => button.textContent === 'Import assignments')!;
    expect(submit.disabled).toBe(false);
    act(() => submit.click());
    const imported = Object.values(useFolio.getState().commitments);
    expect(imported).toEqual(expect.arrayContaining([
      expect.objectContaining({ courseId: 'older-course', title: 'Quiz', hacGrade: expect.objectContaining({ assignmentWeight: 1 }) }),
      expect.objectContaining({ courseId: 'older-course', title: 'Exam', hacGrade: expect.objectContaining({ assignmentWeight: 2, weightedScore: 160, weightedTotal: 200 }) }),
    ]));
  } finally {
    act(() => root.unmount()); host.remove(); act(() => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});

it('creates a Planning term from HAC import and names the exact assignment that needs review', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const before = useFolio.getState();
  await act(async () => { useFolio.setState({ activeTermId: undefined, terms: {}, courses: {}, commitments: {} }); });
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => { root.render(<HacImport />); });
    const toggle = host.querySelector<HTMLButtonElement>('.hac-import-head button');
    expect(toggle).not.toBeNull();
    if (!host.querySelector('textarea')) await act(async () => { toggle!.click(); });
    const textarea = host.querySelector('textarea')!;
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    await act(async () => { setValue.call(textarea, '1234 - 1 Math (Last Updated: 11/20/2026) AVG 99\n11/02/2026\t\tQuiz\tFormative\t95\t100'); textarea.dispatchEvent(new Event('input', { bubbles: true })); });
    await act(async () => { [...host.querySelectorAll('button')].find(button => button.textContent === 'Review pasted grades')!.click(); });
    await act(async () => { [...host.querySelectorAll('button')].find(button => button.textContent === 'Create a term for this report')!.click(); });
    const inputs = host.querySelectorAll<HTMLInputElement>('.hac-new-term input');
    const value = (el: HTMLInputElement, next: string) => { const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!; setter.call(el, next); el.dispatchEvent(new Event('input', { bubbles: true })); };
    await act(async () => { value(inputs[0], 'Fall 2026'); value(inputs[1], '2026-08-01'); value(inputs[2], '2026-12-20'); });
    await act(async () => { [...host.querySelectorAll('button')].find(button => button.textContent === 'Create and use term')!.click(); });
    expect(Object.values(useFolio.getState().terms).some(term => term.name === 'Fall 2026')).toBe(true);
    await act(async () => { [...host.querySelectorAll('button')].find(button => button.textContent === 'Add a missed assignment')!.click(); });
    expect(host.textContent).toContain('Review assignment 2 · 1234 - 1 Math');
    expect(host.textContent).toContain('assignment name, category, due date, score');
    expect([...host.querySelectorAll('button')].find(button => button.textContent === 'Import assignments')!.disabled).toBe(true);
  } finally {
    await act(async () => { root.unmount(); }); host.remove(); await act(async () => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});
