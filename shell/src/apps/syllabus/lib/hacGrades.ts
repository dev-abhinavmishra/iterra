import type { Commitment, Course } from './types';
export type HacSettings = NonNullable<Course['hacGradeSettings']>[string];
export interface CategoryResult { name: string; earned: number; possible: number; average: number | null; weight: number | undefined; count: number }
const categoryKey = (value: string) => value.trim().toLowerCase();
export function hacCourseSummary(course: Course, work: Commitment[], period: string) {
  const settings = course.hacGradeSettings?.[period];
  const grades = work.filter(item => item.status !== 'dropped' && item.hacGrade && String(item.hacGrade.gradingPeriod ?? 'unassigned') === period);
  const categories = new Map<string, CategoryResult>();
  for (const item of grades) {
    const grade = item.hacGrade!;
    const key = categoryKey(grade.category);
    const category = categories.get(key) ?? { name: grade.category, earned: 0, possible: 0, average: null, weight: settings?.weights[key], count: 0 };
    if (grade.weightedScore !== undefined && grade.weightedTotal !== undefined) { category.earned += grade.weightedScore; category.possible += grade.weightedTotal; if (grade.weightedTotal > 0) category.count++; }
    else if (grade.total !== null && grade.total > 0) { const factor = grade.assignmentWeight ?? 1; category.earned += grade.score * factor; category.possible += grade.total * factor; if (factor > 0) category.count++; }
    categories.set(key, category);
  }
  const results = [...categories.values()].map(category => ({ ...category, average: category.possible ? category.earned / category.possible * 100 : null }));
  const weights = Object.values(settings?.weights ?? {});
  const valid = results.length > 0 && weights.length > 0 && weights.every(n => Number.isFinite(n) && n >= 0) && Math.abs(weights.reduce((a,b) => a+b, 0) - 100) < 0.01 && results.every(c => c.weight !== undefined) && Object.entries(settings?.weights ?? {}).every(([name, weight]) => weight === 0 || results.some(c => categoryKey(c.name) === name && c.average !== null));
  const average = valid ? results.reduce((sum, c) => sum + (c.average ?? 0) * (c.weight ?? 0) / 100, 0) : null;
  const mode = settings?.bonus ?? 'auto';
  const label = course.code + ' ' + course.name;
  const bonus = mode === 'standard' ? 0 : mode === 'ap' ? 8 : mode === 'advanced' ? 5 : /(?:^|[^a-z])ap(?:[^a-z]|$)/i.test(label) ? 8 : /(?:^|[^a-z])adv(?:anced)?|dual/i.test(label) ? 5 : 0;
  return { categories: results, average, weighted: average === null ? null : average + bonus, bonus, assumedWeights: grades.filter(c => c.hacGrade?.total !== null && c.hacGrade?.assignmentWeight === undefined && c.hacGrade?.weightedTotal === undefined).length, excluded: grades.filter(c => c.hacGrade?.total === null).length };
}
export function fourPoint(value: number) { return value >= 90 ? 4 : value >= 80 ? 3 : value >= 70 ? 2 : 0; }
/** Required points on one next assignment, with other category averages held constant. */
export function requiredOnNext(categories: CategoryResult[], categoryName: string, target: number, nextPossible: number, nextWeight = 1): number | null {
  const chosen = categories.find(c => categoryKey(c.name) === categoryKey(categoryName));
  if (!chosen || !chosen.weight || !Number.isFinite(target) || !Number.isFinite(nextPossible) || nextPossible <= 0 || !Number.isFinite(nextWeight) || nextWeight <= 0 || categories.some(c => c.weight === undefined || (c !== chosen && c.weight > 0 && c.average === null))) return null;
  const other = categories.filter(c => c !== chosen).reduce((sum, c) => sum + (c.average ?? 0) * (c.weight ?? 0) / 100, 0);
  return (((target - other) / chosen.weight) * (chosen.possible + nextPossible * nextWeight) - chosen.earned) / nextWeight;
}
