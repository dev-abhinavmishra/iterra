// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useFolio } from '../store';
import { GradesView } from './GradesView';

it('clears HAC grades while keeping assignments and manual grades', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const before = useFolio.getState();
  const term = { id: 'term', name: 'Fall', startDate: '2026-08-01', endDate: '2026-12-20', timezone: 'UTC', createdAt: '' };
  const course = { id: 'course', termId: term.id, code: 'MATH', name: 'Math', color: 'navy' as const, archived: false, createdAt: '' };
  const imported = { id: 'imported', courseId: course.id, type: 'assignment' as const, title: 'Quiz', dueAt: '2026-11-02T23:59:00', weight: 0, estimatedMinutes: 0, loggedMinutes: 0, status: 'done' as const, grade: 95, hacGrade: { score: 95, total: 100, category: 'Formative', due: '2026-11-02', assignmentWeight: 1, gradingPeriod: 1 as const }, pinned: false, dependencies: [], createdAt: '' };
  const manual = { ...imported, id: 'manual', title: 'Essay', grade: 87, hacGrade: undefined };
  await act(async () => { useFolio.setState({ activeTermId: term.id, terms: { [term.id]: term }, courses: { [course.id]: course }, commitments: { imported, manual } }); });
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => { root.render(<GradesView onOpenCourse={() => {}} onInspect={() => {}} />); });
    await act(async () => { [...host.querySelectorAll('button')].find(button => button.textContent?.includes('Clear imported grades'))!.click(); });
    expect(host.textContent).toContain('Remove scores and HAC weight details from 1 record?');
    await act(async () => { [...host.querySelectorAll('button')].find(button => button.textContent === 'Clear grades')!.click(); });
    const commitments = useFolio.getState().commitments;
    expect(commitments.imported).toMatchObject({ title: 'Quiz', courseId: course.id, status: 'done' });
    expect(commitments.imported.hacGrade).toBeUndefined();
    expect(commitments.imported.grade).toBeUndefined();
    expect(commitments.manual).toMatchObject({ title: 'Essay', grade: 87 });
  } finally {
    await act(async () => { root.unmount(); }); host.remove(); await act(async () => { useFolio.setState(before, true); }); vi.unstubAllGlobals();
  }
});
