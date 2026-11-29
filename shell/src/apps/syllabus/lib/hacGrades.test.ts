import { describe, expect, it } from 'vitest';
import { fourPoint, hacCourseSummary, requiredOnNext } from './hacGrades';
import type { Commitment, Course } from './types';
const course = { id: 'a', termId: 'term', color: 'navy', archived: false, createdAt: '', name: 'AP Precal Dual', code: 'MATH', hacGradeSettings: { '2': { weights: { formative: 40, summative: 60 } } } } as Course;
const assignment = (category: string, score: number, total: number, weight: number): Commitment => ({ courseId: 'a', hacGrade: { category, score, total, due: '2026-11-01', gradingPeriod: 2, assignmentWeight: weight, weightedScore: score * weight, weightedTotal: total * weight } } as Commitment);
describe('HAC grade calculations', () => {
  it('uses assignment and category weights and adds only the AP bonus', () => {
    const result = hacCourseSummary(course, [assignment('Formative', 100, 100, 2), assignment('Formative', 20, 100, 0), assignment('Summative', 105, 100, 1)], '2');
    expect(result.average).toBe(103);
    expect(result.weighted).toBe(111);
    expect(result.bonus).toBe(8);
    expect(requiredOnNext(result.categories, 'Summative', 100, 100)).toBeCloseTo(95);
  });
  it('requires known weights and uses the requested 4-point bands', () => {
    const noWeights = hacCourseSummary({ ...course, hacGradeSettings: undefined }, [assignment('Formative', 90, 100, 1)], '2');
    expect(noWeights.average).toBeNull();
    expect([fourPoint(90), fourPoint(80), fourPoint(70), fourPoint(69)]).toEqual([4, 3, 2, 0]);
  });
});
