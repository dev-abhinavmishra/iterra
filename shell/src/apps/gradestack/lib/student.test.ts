import { expect, it } from 'vitest';
import type { Scan, Test } from '../store';
import { attemptQuestionStats, attemptQuestions, keyComplete, missedAttemptQuestions, scanMatchesStudent, studentScans } from './student';

const test: Test = {
  id: 'practice', name: 'Stoichiometry drill', date: '2026-11-20', numQuestions: 4,
  format: 'A-D', includeStudentId: false,
  sections: [
    { id: 's1', count: 3, format: 'A-D' },
    { id: 's2', count: 1, format: 'A-D-M' },
  ],
  answerKey: { 1: 'B', 2: 'A', 3: 'D', 4: 'A,C' },
  questionTopics: { 2: 'Moles', 4: 'Bonding' },
};

const scan = (id: string, fields: Partial<Scan> = {}): Scan => ({
  id, testId: 'practice', studentId: 'S-1', studentName: 'Ada',
  rawScore: 2, maxScore: 4, percentage: 50, grade: 'C', needsReview: false,
  responses: { 1: 'B', 2: 'C', 3: '', 4: 'A' }, source: 'digital', ...fields,
});

it('matches a student by name or id without leaking teacher scans', () => {
  const mine = scan('mine');
  const theirs = scan('theirs', { studentName: 'Grace', studentId: 'S-2' });
  const profile = { name: 'Ada', id: 'S-1' };
  expect(scanMatchesStudent(mine, profile)).toBe(true);
  expect(scanMatchesStudent(theirs, profile)).toBe(false);
  expect(studentScans([mine, theirs], profile)).toEqual([mine]);
  expect(studentScans([mine, theirs], { name: '', id: '' })).toEqual([]);
});

it('builds a question-by-question attempt review with honest statuses', () => {
  const questions = attemptQuestions(test, scan('one'), true);
  expect(questions.map(question => [question.number, question.status])).toEqual([
    [1, 'correct'], [2, 'incorrect'], [3, 'blank'], [4, 'partial'],
  ]);
  expect(missedAttemptQuestions(test, scan('one'), true).map(question => question.number)).toEqual([2, 3, 4]);
  expect(keyComplete(test)).toBe(true);
});

it('rolls attempts up into per-question stats for student analytics', () => {
  const stats = attemptQuestionStats(test, [scan('one'), scan('two', {
    responses: { 1: 'B', 2: 'A', 3: 'D', 4: 'A,C' },
  })], true);
  expect(stats.map(question => [question.number, question.correct, question.missed])).toEqual([
    [1, 2, 0], [2, 1, 1], [3, 1, 1], [4, 1, 1],
  ]);
  expect(stats[3]).toMatchObject({ attempts: 2, answered: 2, correct: 1, partial: 1, topic: 'Bonding' });
});
