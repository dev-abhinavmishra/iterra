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
    act(() => { setValue.call(textarea, '1234 - 1 Math (Last Updated: 11/20/2026) AVG 99\n11/02/2026\t\tQuiz\tFormative\t95\t100'); textarea.dispatchEvent(new Event('input', { bubbles: true })); });
    const review = [...host.querySelectorAll('button')].find(button => button.textContent === 'Review pasted grades')!;
    act(() => review.click());
    const selects = host.querySelectorAll('select');
    expect(selects).toHaveLength(2);
    expect(selects[1].textContent).toContain('Previous semester');
    act(() => { selects[1].value = 'older-course'; selects[1].dispatchEvent(new Event('change', { bubbles: true })); });
    expect(selects[1].value).toBe('older-course');
    expect(host.textContent).toContain('saved to the course’s existing Planning term');
    act(() => { selects[0].value = '1'; selects[0].dispatchEvent(new Event('change', { bubbles: true })); });
    const submit = [...host.querySelectorAll('button')].find(button => button.textContent === 'Import assignments')!;
    expect(submit.disabled).toBe(false);
    act(() => submit.click());
    expect(Object.values(useFolio.getState().commitments)).toEqual(expect.arrayContaining([expect.objectContaining({ courseId: 'older-course', title: 'Quiz' })]));
  } finally {
    act(() => root.unmount()); host.remove(); act(() => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});
