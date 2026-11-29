import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { parseISO } from 'date-fns';
import { useStore } from '../store';
import { Button, Chip, EmptyState, PageHeader } from '../components/ui';
import { FORMAT_LABELS } from '../lib/grading';
import { attemptQuestionStats, attemptStats, missedAttemptQuestions, studentScans } from '../lib/student';
import { courseKeyFor, fmtLoggedMinutes, folioUrlFor, useCourseLoggedMinutes } from '../lib/iterra-adapter';
import { openTerrain } from '../components/terrain';
import { AssessmentReview } from './AssessmentReview';

export function ScoreAnalytics() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  const testId = searchParams.get('testId');
  const tests = useStore(state => state.tests);
  const scans = useStore(state => state.scans);
  const studentProfile = useStore(state => state.studentProfile);
  const user = useStore(state => state.user);
  const partialCredit = useStore(state => state.partialCredit);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewScanId, setReviewScanId] = useState<string | null>(null);

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    if (!query.has('review')) return;
    setReviewScanId(query.get('reviewScan'));
    setReviewOpen(true);
    query.delete('review');
    query.delete('reviewScan');
    navigate({ search: query.toString() }, { replace: true });
  }, [location.search, navigate]);

  const fallbackName = user?.displayName || (user?.email ? user.email.split('@')[0] : '');
  const hasProfile = Boolean(studentProfile.name || studentProfile.id);
  const profileName = hasProfile ? studentProfile.name : fallbackName;
  const profileId = hasProfile ? studentProfile.id : '';
  const mine = useMemo(
    () => studentScans(scans, { name: profileName, id: profileId }),
    [profileName, profileId, scans],
  );

  const test = useMemo(() => {
    if (testId && tests.some((item) => item.id === testId)) {
      return tests.find((item) => item.id === testId);
    }
    return tests.find((item) => mine.some((scan) => scan.testId === item.id)) || tests[0];
  }, [tests, testId, mine]);

  const testScans = useMemo(
    () => (test ? mine.filter((scan) => scan.testId === test.id) : []),
    [mine, test],
  );
  /* ?reviewScan names one attempt explicitly (course dossier "Plan review",
     grade entities) — resolve it across the assessment's sheets, not only
     the student's filtered attempts, or the link opens an empty review. */
  const assessmentScans = useMemo(
    () => (test ? scans.filter((scan) => scan.testId === test.id) : []),
    [scans, test],
  );
  const summary = useMemo(() => attemptStats(testScans), [testScans]);
  const questionStats = useMemo(
    () => (test ? attemptQuestionStats(test, testScans, partialCredit) : []),
    [test, testScans, partialCredit],
  );
  const weakQuestions = useMemo(
    () => questionStats
      .filter((question) => question.missed > 0)
      .sort((a, b) => b.missed - a.missed || a.number - b.number),
    [questionStats],
  );
  const trend = useMemo(
    () => [...testScans].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)),
    [testScans],
  );
  const reviewScan = reviewScanId ? assessmentScans.find((scan) => scan.id === reviewScanId) || null : null;
  const reviewScans = reviewScanId ? (reviewScan ? [reviewScan] : []) : testScans;

  /* a ?testId= naming no known test falls back to the first assessment —
     say so once, or the user reads another suite's scores as the link's */
  const warnedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!testId || !tests.length || tests.some((item) => item.id === testId)) return;
    if (warnedRef.current === testId) return;
    warnedRef.current = testId;
    try {
      window.dispatchEvent(new CustomEvent('iterra:toast', {
        detail: { text: 'That assessment is gone — showing your latest practice instead' },
      }));
    } catch { /* ambient listener absent */ }
  }, [testId, tests]);

  /* the terrain listens for 'iterra:select-object' — landing on a suite's
     analytics puts it in the context panel like picking it in Search */
  useEffect(() => {
    if (!test || !(window as any).__iterraIntegrated) return;
    try {
      window.dispatchEvent(new CustomEvent('iterra:select-object', {
        detail: {
          key: `gradestack:assessment:${test.id}`,
          app: 'gradestack', type: 'assessment', id: test.id,
          title: test.name || 'Assessment',
          sub: `${test.numQuestions || 0} questions`,
          course: test.courseName, courseId: courseKeyFor(test.courseName) || undefined,
          url: `/apps/gradestack/?assessment=${encodeURIComponent(test.id)}`,
        },
      }));
    } catch { /* notice dispatch is best-effort */ }
  }, [test?.id]);

  const loggedMinutes = useCourseLoggedMinutes(test?.courseName);

  if (!test) {
    const isNoTests = tests.length === 0;
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-10 max-w-2xl mx-auto text-center">
        <EmptyState
          icon={isNoTests ? 'library_books' : 'search_off'}
          title={isNoTests ? 'No assessments yet' : 'Assessment not found'}
          body={isNoTests
            ? 'Build a practice sheet to start tracking scores.'
            : "That assessment isn't on the desk — it may have been deleted."}
        >
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!isNoTests && (
              <Link to="/history" className="px-6 py-2.5 border border-hairline-strong text-ink rounded-md font-semibold text-sm hover:border-ink transition-colors">
                Back to assessments
              </Link>
            )}
            <Link to="/builder" className="px-6 py-2.5 bg-mark text-on-mark rounded-md font-semibold text-sm hover:bg-mark-deep transition-colors">
              Build practice sheet
            </Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  const totalQuestionAttempts = questionStats.reduce((sum, question) => sum + question.attempts, 0);
  const totalCorrect = questionStats.reduce((sum, question) => sum + question.correct, 0);
  const questionAccuracy = totalQuestionAttempts > 0
    ? Math.round((totalCorrect / totalQuestionAttempts) * 100)
    : null;

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto w-full flex-1">
      <PageHeader
        title={test.name}
        description={`${test.courseName ? `${test.courseName} · ` : ''}${parseISO(test.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} · ${test.numQuestions} questions`}
      >
        {(window as any).__iterraIntegrated && (
          <Button variant="outline" onClick={() => { setReviewScanId(null); setReviewOpen(true); }} className="h-10 text-sm" icon="style">
            Review misses
          </Button>
        )}
        <Link to={`/scan?testId=${test.id}`} className="inline-flex items-center gap-2 border border-hairline-strong text-ink font-semibold text-sm px-4 h-10 rounded-md hover:border-ink transition-colors">
          Grade my sheet
        </Link>
        <Link to={`/take?testId=${test.id}`} className="inline-flex items-center gap-2 bg-mark text-on-mark font-semibold text-sm px-5 h-10 rounded-md hover:bg-mark-deep transition-colors">
          Retake
        </Link>
      </PageHeader>

      {/* weights carried in from the syllabus registry via weights.import —
          the chip names the folio as their source and links back to it */}
      {test.weights && Object.keys(test.weights).length > 0 && (
        <div className="flex flex-wrap items-center gap-2 -mt-4 mb-6">
          <Chip tone="neutral">
            weights · {Object.entries(test.weights).map(([key, value]) => `${key} ${value}`).join(' · ')}
          </Chip>
          <button
            type="button"
            onClick={() => void folioUrlFor(test.courseName).then(openTerrain)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-mark/40 text-mark-deep bg-mark-mist/60 dark:text-mark text-[11px] font-semibold hover:border-mark transition-colors"
            title="These categories came from the syllabus folio"
          >
            from the folio →
          </button>
        </div>
      )}

      {testScans.length === 0 ? (
        <div className="doc">
          <EmptyState
            icon="fact_check"
            title="No attempts for you yet"
            body="Take this assessment digitally or scan a sheet with your mark-book identity, then your scores and missed questions will collect here."
          >
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to={`/take?testId=${test.id}`} className="px-6 py-2.5 bg-mark text-on-mark rounded-md font-semibold text-sm hover:bg-mark-deep transition-colors">
                Take it now
              </Link>
              <Link to="/results" className="px-6 py-2.5 border border-hairline-strong text-ink rounded-md font-semibold text-sm hover:border-ink transition-colors">
                Set my identity
              </Link>
            </div>
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Attempts', value: summary.count },
              { label: 'Average', value: summary.average == null ? '—' : `${summary.average}%` },
              { label: 'Best', value: summary.best == null ? '—' : `${summary.best}%` },
              { label: 'Question accuracy', value: questionAccuracy == null ? '—' : `${questionAccuracy}%` },
            ].map((stat) => (
              <div key={stat.label} className="doc p-5">
                <span className="ledger-label">{stat.label}</span>
                <p className="font-display text-3xl font-bold text-ink mt-2">{stat.value}</p>
                {stat.label === 'Average' && loggedMinutes != null && (
                  <button
                    type="button"
                    onClick={() => openTerrain('/apps/timer/')}
                    className="text-xs text-pencil mt-3 hover:text-mark-deep hover:underline underline-offset-2 transition-colors"
                    title="Open the Timer sessions these minutes came from"
                  >
                    {fmtLoggedMinutes(loggedMinutes)} logged in Timer →
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            <div className="lg:col-span-7 doc p-6">
              <div className="flex justify-between items-baseline mb-6">
                <h3 className="font-display text-lg font-semibold">Score Trend</h3>
                <span className="ledger-label">{trend.length} attempt{trend.length === 1 ? '' : 's'}</span>
              </div>
              <div className="relative h-[220px] border-b border-l border-hairline-strong">
                <div className="absolute -left-7 top-0 h-full flex flex-col justify-between text-[10px] text-faint font-mono py-0.5">
                  <span>100</span><span>50</span><span>0</span>
                </div>
                {trend.length < 2 ? (
                  <div className="absolute inset-0 flex items-center justify-center text-center text-faint text-sm px-6">
                    Take this assessment again to see a trend.
                  </div>
                ) : (
                  <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                    <path
                      d={`M 0 100 ${trend.map((scan, index) => `L ${(index / (trend.length - 1)) * 100} ${100 - scan.percentage}`).join(' ')} L 100 100 Z`}
                      fill="var(--color-mark)"
                      opacity="0.08"
                    />
                    <polyline
                      fill="none"
                      points={trend.map((scan, index) => `${(index / (trend.length - 1)) * 100},${100 - scan.percentage}`).join(' ')}
                      stroke="var(--color-mark)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    {trend.map((scan, index) => (
                      <circle
                        key={scan.id}
                        cx={(index / (trend.length - 1)) * 100}
                        cy={100 - scan.percentage}
                        r="4"
                        className="fill-form stroke-mark"
                        strokeWidth="2.5"
                      >
                        <title>{new Date(scan.createdAt || Date.now()).toLocaleDateString()} · {scan.percentage}%</title>
                      </circle>
                    ))}
                  </svg>
                )}
              </div>
              <div className="flex justify-between text-[10px] text-faint font-mono mt-2 px-1">
                {trend.length >= 2
                  ? trend.map((scan, index) => (
                    <span key={scan.id} title={new Date(scan.createdAt || Date.now()).toLocaleDateString()}>
                      A{index + 1}
                    </span>
                  ))
                  : <span />}
              </div>
            </div>

            <div className="lg:col-span-5 doc flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-hairline flex justify-between items-center bg-surface-container-low">
                <h3 className="font-display text-lg font-semibold">Questions to Review</h3>
                <span className="ledger-label">{weakQuestions.length} shaky</span>
              </div>
              <div className="flex-1 overflow-y-auto" style={{ maxHeight: '290px' }}>
                {weakQuestions.length === 0 ? (
                  <div className="px-6 py-10 text-sm text-pencil text-center">Every keyed question has been clean across your attempts.</div>
                ) : (
                  <ul className="divide-y divide-hairline">
                    {weakQuestions.slice(0, 12).map((question) => {
                      const cleanRate = question.attempts > 0 ? Math.round((question.correct / question.attempts) * 100) : 0;
                      return (
                        <li key={question.number} className="px-5 py-3 hover:bg-surface-container-low transition-colors">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className={`font-mono text-xs font-semibold w-8 h-8 shrink-0 rounded-full border flex items-center justify-center ${cleanRate < 50 ? 'border-red/40 text-red bg-red-mist/50' : 'border-hairline-strong text-pencil'}`}>
                                {question.number}
                              </span>
                              <div className="flex min-w-0 flex-col">
                                <span className="text-sm font-semibold text-ink truncate">{question.topic || FORMAT_LABELS[question.format as keyof typeof FORMAT_LABELS] || question.format}</span>
                                <span className="text-[11px] text-faint">
                                  {question.missed} missed · {question.correct} clean · {question.partial} partial · {question.blank} blank
                                </span>
                              </div>
                            </div>
                            <span className={`pl-2 font-mono text-sm font-semibold ${cleanRate < 50 ? 'text-red' : 'text-mark-deep'}`}>{cleanRate}%</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <div className="doc overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline bg-surface-container-low flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Your Attempts</h3>
              <span className="ledger-label">{testScans.length} on file</span>
            </div>
            <ul className="divide-y divide-hairline">
              {[...testScans]
                .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
                .map((scan) => {
                  const missed = missedAttemptQuestions(test, scan, partialCredit).length;
                  return (
                    <li key={scan.id} className="px-6 py-4 flex flex-col md:flex-row md:items-center gap-4 hover:bg-surface-container-low transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-ink truncate">{scan.studentName}</h4>
                          {scan.needsReview && <Chip tone="red">needs review</Chip>}
                          <Chip tone="neutral">{scan.source === 'digital' ? 'self-test' : scan.source === 'pdf' ? 'filled PDF' : 'scanned'}</Chip>
                        </div>
                        <p className="text-xs text-pencil mt-1">
                          {new Date(scan.createdAt || Date.now()).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          {scan.batchName ? ` · ${scan.batchName}` : ''}
                          {` · ${missed} missed`}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-mono text-lg font-semibold text-ink">{scan.percentage}%</p>
                          <p className="text-[11px] text-faint font-mono">{scan.rawScore}/{scan.maxScore} · {scan.grade}</p>
                        </div>
                        <Link to={`/results?scanId=${scan.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-mark hover:text-mark-deep px-2 py-1">
                          Review <span aria-hidden>→</span>
                        </Link>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>
        </>
      )}

      {reviewOpen && (
        <AssessmentReview
          key={`${test.id}:${reviewScanId ?? 'all'}`}
          test={test}
          scans={reviewScans}
          scope={reviewScan ? 'This attempt' : 'Your attempts'}
          courseId={courseKeyFor(test.courseName) || undefined}
          onClose={() => setReviewOpen(false)}
        />
      )}
    </div>
  );
}
