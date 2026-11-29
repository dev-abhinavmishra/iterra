import { useState } from 'react';
import { useFolio } from '../store';
import { fourPoint, hacCourseSummary, requiredOnNext, type HacSettings } from '../lib/hacGrades';
import type { Commitment, Course } from '../lib/types';

const format = (n: number) => Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
export function GradeInsights({ courses, commitments, period }: { courses: Course[]; commitments: Commitment[]; period: string }) {
  if (period === 'all' || period === 'unassigned') return <p className="hac-insight-intro">Choose a grading period above to calculate course averages and GPA for that period.</p>;
  const results = courses.map(course => ({ course, book: hacCourseSummary(course, commitments.filter(c => c.courseId === course.id), period) })).filter(item => item.book.categories.length);
  if (!results.length) return <p className="hac-insight-intro">No HAC grades in this period yet. Import a report to get started.</p>;
  const complete = results.filter(item => item.book.average !== null);
  const allComplete = complete.length === results.length;
  const avg = (values: number[]) => values.reduce((a,b) => a+b,0) / values.length;
  const ranked = [...complete].sort((a,b) => b.book.average! - a.book.average!);
  const assignments = commitments.filter(c => c.status !== 'dropped' && c.hacGrade && c.hacGrade.total !== null && c.hacGrade.total > 0 && String(c.hacGrade.gradingPeriod ?? 'unassigned') === period && results.some(r => r.course.id === c.courseId))
    .map(c => ({ title: c.title, percent: c.hacGrade!.score / c.hacGrade!.total! * 100 })).sort((a,b) => b.percent - a.percent);
  return <section className="hac-insights" aria-label="Grading period analysis">
    <div><p className="kicker">PERIOD {period} · SEMESTER {Number(period) <= 2 ? 1 : 2}</p><h2 className="slab text-xl">Grade overview</h2>
      <p>Category averages use weighted points when supplied, otherwise earned points divided by possible points. Enter course weights to calculate the course average.</p></div>
    {allComplete ? <div className="hac-metrics"><div><span>Unweighted GPA</span><strong>{format(avg(complete.map(x => Math.min(100, x.book.average!))))}</strong><small>100-point scale; each course capped at 100</small></div><div><span>Weighted GPA</span><strong>{format(avg(complete.map(x => x.book.weighted!)))}</strong><small>100-point scale, with course bonuses</small></div><div><span>Unweighted GPA</span><strong>{format(avg(complete.map(x => fourPoint(x.book.average!))))}</strong><small>4-point scale</small></div></div> : <p className="hac-insight-note">GPA is available when category weights are complete for all {results.length} courses with grades in this period. {complete.length} ready.</p>}
    {results.some(item => item.book.assumedWeights > 0) && <p className="hac-insight-note" role="status">Estimated: assignments without an individual weight are counted as weight 1. Paste HAC Full View to import the actual weights.</p>}
    {ranked.length > 0 && <p className="hac-insight-note">Highest course: <strong>{ranked[0].course.name} · {format(ranked[0].book.average!)}%</strong> · Lowest course: <strong>{ranked[ranked.length - 1].course.name} · {format(ranked[ranked.length - 1].book.average!)}%</strong>{!allComplete && ' (among courses with complete weights)'}</p>}
    {assignments.length > 0 && <p className="hac-insight-note">Highest assignment: <strong>{assignments[0].title} · {format(assignments[0].percent)}%</strong> · Lowest assignment: <strong>{assignments[assignments.length - 1].title} · {format(assignments[assignments.length - 1].percent)}%</strong></p>}
    <div className="hac-course-insights">{results.map(({ course, book }) => <CourseInsight key={course.id} course={course} period={period} book={book} />)}</div>
  </section>;
}
function CourseInsight({ course, period, book }: { course: Course; period: string; book: ReturnType<typeof hacCourseSummary> }) {
  const updateCourse = useFolio(s => s.updateCourse);
  const settings = course.hacGradeSettings?.[period] ?? { weights: {} };
  const [nextCategory, setNextCategory] = useState('');
  const [nextPoints, setNextPoints] = useState('100');
  const [nextWeight, setNextWeight] = useState('1');
  const update = (patch: Partial<HacSettings>) => updateCourse(course.id, { hacGradeSettings: { ...course.hacGradeSettings, [period]: { ...settings, ...patch } } });
  const weightsTotal = Object.values(settings.weights).reduce((a,b) => a+b,0);
  const required = book.average !== null && settings.target !== undefined ? requiredOnNext(book.categories, nextCategory, settings.target, Number(nextPoints), Number(nextWeight)) : null;
  return <details className="hac-course-insight"><summary><span><strong>{course.name}</strong><small>{course.code} · {book.categories.length} categories</small></span><b>{book.average === null ? 'Set weights' : format(book.average) + '%'}</b></summary>
    <div className="hac-insight-body"><p>Enter weights totaling 100%. These settings apply to period {period} only.</p>
      {book.categories.map(category => { const key = category.name.trim().toLowerCase(); return <div className="hac-category" key={key}><span>{category.name}<small>{category.count} scored · {category.average === null ? 'No points' : format(category.average) + '%'}</small></span><label>Weight %<input type="number" min="0" max="100" value={settings.weights[key] ?? ''} onChange={e => { const weights = { ...settings.weights }; if (e.target.value === '') delete weights[key]; else weights[key] = Number(e.target.value); update({ weights }); }} /></label></div>; })}
      <p className="hac-insight-note">Weights: {format(weightsTotal)} / 100%{book.excluded > 0 && ' · ' + book.excluded + ' scores without possible points excluded'}{book.assumedWeights > 0 && ' · ' + book.assumedWeights + ' assignment weights assumed to be 1'}</p>
      <label>Course level <select value={settings.bonus ?? 'auto'} onChange={e => update({ bonus: e.target.value as HacSettings['bonus'] })}><option value="auto">Automatic (+{book.bonus})</option><option value="standard">Standard (+0)</option><option value="ap">AP (+8)</option><option value="advanced">Advanced or Dual (+5)</option></select></label>
      {book.average !== null && <p>Unweighted {format(book.average)}% · weighted {format(book.weighted!)}% (+{book.bonus})</p>}
      <div className="hac-goal"><h3>Plan your next grade</h3><p>Estimate the score needed on one more assignment, keeping other categories unchanged.</p>
        <label>Target course average %<input type="number" min="0" value={settings.target ?? ''} onChange={e => update({ target: e.target.value === '' ? undefined : Number(e.target.value) })} /></label>
        <label>Next assignment category<select value={nextCategory} onChange={e => setNextCategory(e.target.value)}><option value="">Choose category</option>{book.categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}</select></label>
        <label>Possible points<input type="number" min="0.01" value={nextPoints} onChange={e => setNextPoints(e.target.value)} /></label><label>Assignment weight<input type="number" min="0.01" step="any" value={nextWeight} onChange={e => setNextWeight(e.target.value)} /></label>
        {required !== null && <p role="status">{required <= 0 ? 'Your target is already met in this scenario.' : required > Number(nextPoints) ? 'Would require ' + format(required) + ' / ' + nextPoints + ' points; the target needs more than a perfect score on this assignment.' : 'You need at least ' + format(Math.ceil(required * 100) / 100) + ' / ' + nextPoints + ' points.'}</p>}
      </div>
    </div></details>;
}
