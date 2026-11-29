import type { Scan, Test } from '../store';
import {
  formatsForTest,
  isMultiple,
  normalizeAnswer,
  optionsFor,
  partialCreditScore,
} from './grading';

export interface StudentProfile {
  name: string;
  id: string;
}

export type AttemptStatus = 'correct' | 'partial' | 'incorrect' | 'blank' | 'unkeyed';

export interface AttemptQuestion {
  number: number;
  format: string;
  options: string[];
  multi: boolean;
  response: string;
  answer: string;
  status: AttemptStatus;
  topic?: string;
}

export interface AttemptQuestionStat {
  number: number;
  format: string;
  topic?: string;
  attempts: number;
  answered: number;
  correct: number;
  partial: number;
  incorrect: number;
  blank: number;
  unkeyed: number;
  missed: number;
}

const clean = (value: string | undefined | null) => (value ?? '').trim().toLowerCase();

export function scanMatchesStudent(scan: Scan, profile: StudentProfile): boolean {
  const name = clean(profile.name);
  const id = clean(profile.id);
  if (!name && !id) return false;
  return (
    (name !== '' && clean(scan.studentName) === name) ||
    (id !== '' && clean(scan.studentId) === id)
  );
}

/** Sheets that belong to the browser's student identity. Without a saved
 *  name/ID there is no honest way to separate "my sheet" from a teacher's
 *  roster, so the student surfaces stay empty until identity is set. */
export function studentScans(scans: Scan[], profile: StudentProfile): Scan[] {
  const hasProfile = Boolean(clean(profile.name) || clean(profile.id));
  if (!hasProfile) return [];
  return scans.filter((scan) => scanMatchesStudent(scan, profile));
}

export function attemptStats(scans: Scan[]) {
  const scored = scans.filter((scan) => typeof scan.percentage === 'number');
  const sorted = [...scans].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return {
    count: scans.length,
    scored: scored.length,
    average: scored.length
      ? Math.round((scored.reduce((sum, scan) => sum + scan.percentage, 0) / scored.length) * 10) / 10
      : null,
    best: scored.length ? Math.max(...scored.map((scan) => scan.percentage)) : null,
    latest: sorted[0] ?? null,
  };
}

export function missingKeyCount(test: Test): number {
  return Array.from({ length: test.numQuestions }, (_, index) => index + 1).filter(
    (question) => !normalizeAnswer(test.answerKey?.[question]),
  ).length;
}

export function keyComplete(test: Test): boolean {
  return missingKeyCount(test) === 0;
}

export function responseStatus(
  response: string | undefined,
  answer: string | undefined,
  partialCredit = false,
): AttemptStatus {
  const student = normalizeAnswer(response);
  const correct = normalizeAnswer(answer);
  if (!correct) return 'unkeyed';
  if (!student) return 'blank';
  if (student === correct) return 'correct';
  if (partialCredit && correct.includes(',')) {
    const share = partialCreditScore(student, correct);
    if (share > 0) return 'partial';
  }
  return 'incorrect';
}

export function attemptQuestions(
  test: Test,
  scan: Scan,
  partialCredit = false,
): AttemptQuestion[] {
  const formats = formatsForTest(test.sections, test.numQuestions, test.format);
  return Array.from({ length: test.numQuestions }, (_, index) => {
    const number = index + 1;
    const format = formats[number - 1] || test.format;
    const answer = test.answerKey?.[number] || '';
    const response = scan.responses?.[number] || '';
    return {
      number,
      format,
      options: optionsFor(format),
      multi: isMultiple(format),
      response,
      answer,
      status: responseStatus(response, answer, partialCredit),
      topic: test.questionTopics?.[number],
    };
  });
}

export function missedAttemptQuestions(test: Test, scan: Scan, partialCredit = false) {
  return attemptQuestions(test, scan, partialCredit).filter(
    (question) => question.status === 'incorrect' || question.status === 'blank' || question.status === 'partial',
  );
}

/** Roll a student's attempts up by question so analytics can show which
 *  items are clean, shaky, or still blank without exposing a class roster. */
export function attemptQuestionStats(
  test: Test,
  scans: Scan[],
  partialCredit = false,
): AttemptQuestionStat[] {
  const formats = formatsForTest(test.sections, test.numQuestions, test.format);
  const perScan = scans.map((scan) => attemptQuestions(test, scan, partialCredit));
  return Array.from({ length: test.numQuestions }, (_, index) => {
    const number = index + 1;
    const stat: AttemptQuestionStat = {
      number,
      format: formats[number - 1] || test.format,
      topic: test.questionTopics?.[number],
      attempts: scans.length,
      answered: 0,
      correct: 0,
      partial: 0,
      incorrect: 0,
      blank: 0,
      unkeyed: 0,
      missed: 0,
    };
    for (const questions of perScan) {
      const question = questions[number - 1];
      if (!question) continue;
      stat[question.status] += 1;
      if (question.status === 'correct' || question.status === 'partial' || question.status === 'incorrect') {
        stat.answered += 1;
      }
      if (question.status === 'incorrect' || question.status === 'blank' || question.status === 'partial') {
        stat.missed += 1;
      }
    }
    return stat;
  });
}
