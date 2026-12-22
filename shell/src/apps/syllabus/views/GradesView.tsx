import { useMemo, useState } from 'react';
import { HacImport } from '../components/HacImport';
import { GradeInsights } from '../components/GradeInsights';
import { useShallow } from 'zustand/react/shallow';
import { ArrowUpRight, BookOpen, Trash2 } from 'lucide-react';
import { useFolio, selectTermCourses } from '../store';
import { buildCourseGradebook, formatRequiredAverage, type CourseGradebook, type GradebookEntry } from '../lib/gradebook';
import { stampDate } from '../lib/utils';
import { courseColorVar } from '../lib/colors';

export function GradesView({ onOpenCourse, onInspect }: {
  onOpenCourse: (id: string) => void;
  onInspect: (id: string) => void;
}) {
  const [period, setPeriod] = useState('all');
  const courses = useFolio(useShallow(selectTermCourses));
  const allCourses = useFolio((state) => state.courses);
  const commitments = useFolio((state) => state.commitments);
  const updateCommitment = useFolio((state) => state.updateCommitment);
  const removeCommitments = useFolio((state) => state.removeCommitments);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [clearMessage, setClearMessage] = useState('');
  const importedGradeCount = Object.values(commitments).filter((commitment) => !!commitment.hacGrade).length;
  const anyGradeCount = Object.values(commitments).filter((commitment) => !!commitment.hacGrade || (typeof commitment.grade === 'number' && Number.isFinite(commitment.grade))).length;

  /* HAC imports file bare 'done' records — weight 0, no minutes, no
     completedAt (a hand-filed done item gets one). Rows whose scores were
     already cleared lose hacGrade/importedFrom, so the signature is the
     fallback; anything scheduled or worked since then drops out too. */
  const importedRows = Object.values(commitments).filter((commitment) =>
    commitment.importedFrom === 'hac' ||
    (commitment.type === 'assignment' && commitment.status === 'done' &&
      commitment.weight === 0 && commitment.estimatedMinutes === 0 && commitment.loggedMinutes === 0 &&
      !commitment.completedAt && !commitment.pinned && (commitment.dependencies?.length ?? 0) === 0));
  const importedByCourse = importedRows.reduce<Record<string, number>>((acc, c) => {
    acc[allCourses[c.courseId]?.code || 'Unfiled'] = (acc[allCourses[c.courseId]?.code || 'Unfiled'] || 0) + 1;
    return acc;
  }, {});
  const clearGrades = (match: (commitment: (typeof commitments)[string]) => boolean, done: (count: number) => void) => {
    const targets = Object.values(useFolio.getState().commitments).filter(match);
    targets.forEach((commitment) => {
      updateCommitment(commitment.id, { grade: undefined, hacGrade: undefined });
    });
    done(targets.length);
  };
  const books = useMemo(() => courses
    .filter((course) => !course.archived)
    .map((course) => buildCourseGradebook(
      course,
      Object.values(commitments).filter((commitment) => commitment.courseId === course.id && (period === 'all' || !commitment.hacGrade || String(commitment.hacGrade.gradingPeriod ?? 'unassigned') === period)),
    )), [courses, commitments, period]);

  return (
    <div className="syllabus-grades max-w-4xl mx-auto px-4 sm:px-6 py-6">
      <header className="mb-6">
        <p className="kicker">TERM LEDGER · SCORES FROM FILED WORK</p>
        <h1 className="slab text-[30px] font-semibold leading-tight mt-1">Grades</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--color-ink-soft)]">
          Scores and weights stay attached to their commitments. Open a record to enter or correct its grade.
          Each course is calculated separately from scored, weighted work.
        </p>
      </header>

      <div className="grade-clear-tools">
        {!confirmClear && importedGradeCount > 0 && (
          <button type="button" className="btn btn--ghost grade-clear-open" onClick={() => { setClearMessage(''); setConfirmClear(true); }}>
            <Trash2 size={13} aria-hidden /> Clear imported grades
          </button>
        )}
        {confirmClear && (
          <div className="grade-clear-confirm" role="group" aria-label="Clear imported grades">
            <p>Remove scores and HAC weight details from {importedGradeCount} record{importedGradeCount === 1 ? '' : 's'}? Courses, assignments, and schedules will stay.</p>
            <button type="button" className="btn btn--late" onClick={() => {
              clearGrades((commitment) => !!commitment.hacGrade, (count) => {
                setConfirmClear(false);
                setClearMessage(`Cleared imported grades from ${count} record${count === 1 ? '' : 's'}. Assignments remain.`);
              });
            }}>Clear grades</button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmClear(false)}>Cancel</button>
          </div>
        )}
        {!confirmClear && !confirmClearAll && anyGradeCount > importedGradeCount && (
          <button type="button" className="btn btn--ghost grade-clear-open" onClick={() => { setClearMessage(''); setConfirmClearAll(true); }}>
            <Trash2 size={13} aria-hidden /> Clear all grades
          </button>
        )}
        {confirmClearAll && (
          <div className="grade-clear-confirm" role="group" aria-label="Clear all grades">
            <p>Remove every score — imported and manually entered — from {anyGradeCount} record{anyGradeCount === 1 ? '' : 's'}? Courses, assignments, and schedules will stay.</p>
            <button type="button" className="btn btn--late" onClick={() => {
              clearGrades((commitment) => !!commitment.hacGrade || (typeof commitment.grade === 'number' && Number.isFinite(commitment.grade)), (count) => {
                setConfirmClearAll(false);
                setClearMessage(`Cleared all grades from ${count} record${count === 1 ? '' : 's'}. Assignments remain.`);
              });
            }}>Clear all grades</button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmClearAll(false)}>Cancel</button>
          </div>
        )}
        {!confirmRemove && importedRows.length > 0 && (
          <button type="button" className="btn btn--ghost grade-clear-open" onClick={() => { setClearMessage(''); setConfirmRemove(true); }}>
            <Trash2 size={13} aria-hidden /> Remove imported coursework ({importedRows.length})
          </button>
        )}
        {confirmRemove && (
          <div className="grade-clear-confirm" role="group" aria-label="Remove imported coursework">
            <p>
              Delete {importedRows.length} imported record{importedRows.length === 1 ? '' : 's'}
              {Object.keys(importedByCourse).length > 0 && ` across ${Object.keys(importedByCourse).length} course${Object.keys(importedByCourse).length === 1 ? '' : 's'}`}
              {' '}({Object.entries(importedByCourse).slice(0, 4).map(([code, n]) => `${code} ${n}`).join(' · ')}
              {Object.keys(importedByCourse).length > 4 ? ' …' : ''})? Anything you filed by hand, scheduled, or logged time against stays — along with the courses themselves.
            </p>
            <button type="button" className="btn btn--late" onClick={() => {
              const ids = importedRows.map((c) => c.id);
              removeCommitments(ids);
              setConfirmRemove(false);
              setClearMessage(`Removed ${ids.length} imported record${ids.length === 1 ? '' : 's'}. Hand-filed work and courses remain.`);
            }}>Remove records</button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmRemove(false)}>Cancel</button>
          </div>
        )}
        {clearMessage && <p className="grade-clear-message" role="status">{clearMessage}</p>}
      </div>
      <HacImport />
      <label className="hac-period-filter">Grading period <select value={period} onChange={e => setPeriod(e.target.value)}><option value="all">All periods</option><option value="1">Period 1 · Semester 1</option><option value="2">Period 2 · Semester 1</option><option value="3">Period 3 · Semester 2</option><option value="4">Period 4 · Semester 2</option><option value="unassigned">Earlier imports · unassigned</option></select></label>
      <GradeInsights courses={courses.filter(course => !course.archived)} commitments={Object.values(commitments)} period={period} />
      {books.length === 0 ? (
        <div className="gradebook-empty" role="status">
          No courses are filed in this term yet. File a course in Semester to start a grade ledger.
        </div>
      ) : (
        <div className="space-y-5">
          {books.map((book) => (
            <CourseGradeCard key={book.course.id} book={book} onOpenCourse={onOpenCourse} onInspect={onInspect} />
          ))}
        </div>
      )}
    </div>
  );
}

function CourseGradeCard({ book, onOpenCourse, onInspect }: {
  book: CourseGradebook;
  onOpenCourse: (id: string) => void;
  onInspect: (id: string) => void;
}) {
  const { course, scenario } = book;
  const total = book.totalWeight;
  const shownRemaining = scenario?.remainingWeight ?? total;
  const targetText = book.targetLabel === 'recognized'
    ? `${course.targetGrade} · ${book.targetPercent}%`
    : book.targetLabel === 'unrecognized'
      ? `Unrecognized: “${course.targetGrade}”`
      : 'Not set';

  return (
    <section className="gradebook-course" aria-labelledby={`gradebook-${course.id}`}>
      <div className="gradebook-course-head" style={{ borderInlineStartColor: courseColorVar(course.color) }}>
        <div className="min-w-0">
          <p className="kicker">{course.code}</p>
          <h2 id={`gradebook-${course.id}`} className="slab text-xl font-semibold leading-tight">{course.name}</h2>
        </div>
        <button className="btn btn--ghost gradebook-open" onClick={() => onOpenCourse(course.id)}>
          <BookOpen size={14} aria-hidden />
          <span>Open course</span>
          <ArrowUpRight size={13} aria-hidden />
        </button>
      </div>

      <div className="gradebook-summary" role="group" aria-label={`${course.code} grade summary`}>
        <SummaryMetric label="Weighted standing" value={scenario ? `${formatPercent(scenario.standing)}%` : 'No weighted scores'} />
        <SummaryMetric label="Scored weight" value={`${scenario?.gradedWeight ?? 0} / ${total}`} detail="weight points" />
        <SummaryMetric label="Ungraded weight" value={`${shownRemaining}`} detail="weight points" />
        <SummaryMetric label="Target" value={targetText} />
      </div>

      <TargetStatus book={book} />

      <div className="gradebook-list-heading">
        <h3 className="kicker">COMMITMENT RECORDS</h3>
        <span className="mono text-[10px] text-[color:var(--color-ink-faint)]">
          {book.entries.length} {book.entries.length === 1 ? 'record' : 'records'}
        </span>
      </div>
      {book.entries.length === 0 ? (
        <p className="gradebook-empty-records">No graded work has been filed for this course.</p>
      ) : (
        <ul className="gradebook-entries" aria-label={`${course.code} commitment records`}>
          {book.entries.map((entry) => (
            <GradeEntryRow key={entry.commitment.id} entry={entry} onInspect={onInspect} />
          ))}
        </ul>
      )}
      {(book.unweightedCount > 0 || book.droppedCount > 0 || book.invalidCount > 0) && (
        <p className="gradebook-footnote">
          {book.unweightedCount > 0 && `${book.unweightedCount} without weight`}
          {book.unweightedCount > 0 && book.droppedCount > 0 && ' · '}
          {book.droppedCount > 0 && `${book.droppedCount} dropped and excluded`}
          {(book.unweightedCount > 0 || book.droppedCount > 0) && book.invalidCount > 0 && ' · '}
          {book.invalidCount > 0 && `${book.invalidCount} invalid score${book.invalidCount === 1 ? '' : 's'} need correction`}
        </p>
      )}
    </section>
  );
}

function SummaryMetric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="gradebook-metric">
      <span className="kicker">{label}</span>
      <span className="gradebook-metric-value">{value}</span>
      {detail && <span className="gradebook-metric-detail">{detail}</span>}
    </div>
  );
}

function TargetStatus({ book }: { book: CourseGradebook }) {
  if (book.targetLabel === 'unset') {
    return <p className="gradebook-target-note">Set a target in the course record to see what average is needed on ungraded work.</p>;
  }
  if (book.targetLabel === 'unrecognized') {
    return <p className="gradebook-target-note" role="status">This target isn’t recognized, so the target calculation is unavailable.</p>;
  }
  const scenario = book.scenario;
  if (!scenario) {
    if (book.requiredAverage != null) {
      return (
        <p className="gradebook-target-note">
          No weighted scores yet. Need an average of <strong>{formatRequiredAverage(book.requiredAverage)}%</strong>
          {' '}across {book.totalWeight} filed weight points to reach {book.course.targetGrade}.
        </p>
      );
    }
    return <p className="gradebook-target-note">No weighted work has been filed yet for the {book.course.targetGrade} target.</p>;
  }
  if (scenario.needed == null) {
    return (
      <p className="gradebook-target-note" role="status">
        No weighted work remains. The final standing {scenario.secured ? 'meets' : 'does not meet'} the target.
      </p>
    );
  }
  if (scenario.secured) {
    return <p className="gradebook-target-note" role="status">Target secured by the current standing; {scenario.remainingWeight} weight points remain ungraded.</p>;
  }
  if (!scenario.reachable) {
    return <p className="gradebook-target-note" role="status">Target is no longer reachable from the current standing and remaining weight.</p>;
  }
  return (
    <p className="gradebook-target-note">
      Need an average of <strong>{formatRequiredAverage(scenario.needed)}%</strong> across {scenario.remainingWeight} remaining weight points to reach {book.course.targetGrade}.
    </p>
  );
}

function GradeEntryRow({ entry, onInspect }: { entry: GradebookEntry; onInspect: (id: string) => void }) {
  const { commitment, state } = entry;
  const status = {
    scored: 'Scored', invalid: 'Invalid score', awaiting: 'Filed · awaiting grade', upcoming: 'Open · no score',
    unweighted: 'Unweighted · excluded', dropped: 'Dropped · excluded',
  }[state];
  const grade = typeof commitment.grade === 'number' && Number.isFinite(commitment.grade)
    ? `${commitment.grade} / 100`
    : commitment.hacGrade ? `${commitment.hacGrade.score} / ${commitment.hacGrade.total ?? 'N/A'}` : '—';

  return (
    <li className="gradebook-entry">
      <div className="min-w-0">
        <button className="gradebook-record-link" onClick={() => onInspect(commitment.id)} aria-label={`Open grade editor for ${commitment.title}`}>
          {commitment.title}
        </button>
        <p className="gradebook-record-meta">{commitment.hacGrade ? `${commitment.hacGrade.category} · ${commitment.hacGrade.gradingPeriod ? `Period ${commitment.hacGrade.gradingPeriod}` : 'Period unassigned'} · HAC: ${commitment.hacGrade.score} / ${commitment.hacGrade.total ?? 'N/A'}` : commitment.type} · due {stampDate(commitment.hacGrade?.due ?? commitment.dueAt.slice(0, 10))}</p>
      </div>
      <span className={`gradebook-record-state gradebook-record-state--${state}`}>{status}</span>
      <span className="gradebook-record-score" aria-label={state === 'scored' || commitment.hacGrade ? `Grade ${grade}, ${status}` : status}>{grade}</span>
      <span className="gradebook-record-weight">{commitment.weight} wt</span>
    </li>
  );
}

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
