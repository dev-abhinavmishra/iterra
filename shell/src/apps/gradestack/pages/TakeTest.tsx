import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { parseISO } from 'date-fns';
import { useStore, Scan, Test } from '../store';
import {
  FORMAT_LABELS,
  formatsForTest,
  gradeResponses,
  isMultiple,
  normalizeAnswer,
  optionsFor,
} from '../lib/grading';
import {
  attemptQuestions,
  keyComplete,
  missedAttemptQuestions,
  missingKeyCount,
  scanMatchesStudent,
} from '../lib/student';
import { courseKeyFor } from '../lib/iterra-adapter';
import { Button, Chip, EmptyState, Field, Icon, Input, Modal, PageHeader } from '../components/ui';
import { AssessmentReview } from './AssessmentReview';

interface SectionRange {
  id: string;
  format: Test['format'];
  start: number;
  end: number;
}

function rangesFor(test: Test): SectionRange[] {
  const sections = test.sections?.length
    ? test.sections
    : [{ id: 'all', count: test.numQuestions, format: test.format }];
  let start = 1;
  return sections.map((section) => {
    const count = Math.max(0, parseInt(section.count as unknown as string) || 0);
    const range = { id: section.id, format: section.format, start, end: start + count - 1 };
    start += count;
    return range;
  }).filter((range) => range.end >= range.start);
}

function answerLabel(value: string | undefined, format: string): string {
  if (format === 'SA') return value?.trim() || '—';
  const clean = normalizeAnswer(value);
  return clean ? clean.split(',').join(', ') : '—';
}

export function TakeTest() {
  const location = useLocation();
  const tests = useStore((state) => state.tests);
  const scans = useStore((state) => state.scans);
  const addScan = useStore((state) => state.addScan);
  const gradingScale = useStore((state) => state.gradingScale);
  const partialCredit = useStore((state) => state.partialCredit);
  const studentProfile = useStore((state) => state.studentProfile);
  const setStudentProfile = useStore((state) => state.setStudentProfile);
  const user = useStore((state) => state.user);

  const requestedTestId = new URLSearchParams(location.search).get('testId');
  const [selectedTestId, setSelectedTestId] = useState(requestedTestId || '');
  const [stage, setStage] = useState<'pick' | 'take' | 'result'>('pick');
  const [responses, setResponses] = useState<Record<number, string>>({});
  const [submittedScan, setSubmittedScan] = useState<Scan | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const fallbackName = user?.displayName || (user?.email ? user.email.split('@')[0] : '');
  const [identityName, setIdentityName] = useState(studentProfile.name || fallbackName);
  const [identityId, setIdentityId] = useState(studentProfile.id);

  useEffect(() => {
    if (!tests.length) return;
    if (requestedTestId && tests.some((test) => test.id === requestedTestId)) {
      setSelectedTestId(requestedTestId);
      return;
    }
    if (!selectedTestId || !tests.some((test) => test.id === selectedTestId)) {
      setSelectedTestId(tests[0].id);
    }
  }, [requestedTestId, selectedTestId, tests]);

  const selectedTest = tests.find((test) => test.id === selectedTestId);
  const formats = useMemo(
    () => (selectedTest ? formatsForTest(selectedTest.sections, selectedTest.numQuestions, selectedTest.format) : []),
    [selectedTest],
  );
  const ranges = useMemo(() => (selectedTest ? rangesFor(selectedTest) : []), [selectedTest]);

  const answeredCount = Object.values(responses).filter((value) => normalizeAnswer(value)).length;
  const unansweredCount = selectedTest ? selectedTest.numQuestions - answeredCount : 0;
  const canTake = Boolean(selectedTest && keyComplete(selectedTest));

  const chooseTest = (test: Test) => {
    setSelectedTestId(test.id);
    setResponses({});
    setSubmittedScan(null);
    setStage('take');
  };

  const backToPick = () => {
    setStage('pick');
    setResponses({});
    setSubmittedScan(null);
    setConfirmSubmit(false);
  };

  const setOption = (question: number, option: string, multi: boolean) => {
    setResponses((previous) => {
      const current = previous[question] ? previous[question].split(',').filter(Boolean) : [];
      if (multi) {
        const next = current.includes(option) ? current.filter((item) => item !== option) : [...current, option];
        next.sort();
        return { ...previous, [question]: next.join(',') };
      }
      return { ...previous, [question]: current[0] === option ? '' : option };
    });
  };

  const submitAttempt = async () => {
    if (!selectedTest || !canTake || submitting) return;
    setSubmitting(true);
    try {
      const name = identityName.trim() || studentProfile.name || fallbackName || 'Me';
      const id = identityId.trim() || studentProfile.id;
      if (name !== studentProfile.name || id !== studentProfile.id) {
        setStudentProfile({ name, id });
      }
      const cleanResponses = Object.fromEntries(
        Object.entries(responses).filter(([, value]) => normalizeAnswer(value)),
      );
      const grade = gradeResponses(cleanResponses, selectedTest.answerKey, selectedTest.numQuestions, gradingScale, partialCredit);
      const scan = await addScan({
        testId: selectedTest.id,
        studentId: id || `SELF-${Date.now().toString(36).toUpperCase()}`,
        studentName: name,
        rawScore: grade.rawScore,
        maxScore: grade.maxScore,
        percentage: grade.percentage,
        grade: grade.grade,
        needsReview: false,
        responses: cleanResponses,
        source: 'digital',
        batchName: 'Self-test',
      });
      setSubmittedScan(scan);
      setStage('result');
      setConfirmSubmit(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (!tests.length) {
    return (
      <div className="flex-1 flex items-center justify-center p-10">
        <EmptyState
          icon="quiz"
          title="No assessments yet"
          body="Build a practice sheet first, mark its answer key, then take it here for an instant score."
        >
          <Link to="/builder" className="inline-flex items-center gap-2 px-6 py-2.5 bg-mark text-on-mark rounded-md font-semibold text-sm hover:bg-mark-deep transition-colors">
            <Icon name="add" size={18} /> Build a practice sheet
          </Link>
        </EmptyState>
      </div>
    );
  }

  if (stage === 'pick') {
    return (
      <div className="p-6 lg:p-10 max-w-6xl mx-auto w-full flex-1">
        <PageHeader
          title="Take an assessment"
          description="Choose an assessment, answer digitally, and get an instant score with the misses pulled out for review."
        >
          <Link to="/results" className="inline-flex items-center gap-2 border border-hairline-strong text-ink font-semibold text-sm px-4 h-10 rounded-md hover:border-ink transition-colors">
            My results
          </Link>
          <Link to="/builder" className="inline-flex items-center gap-2 bg-mark text-on-mark font-semibold text-sm px-5 h-10 rounded-md hover:bg-mark-deep transition-colors">
            <Icon name="add" size={18} /> Practice sheet
          </Link>
        </PageHeader>

        <div className="doc p-6 mb-6 grid gap-4 md:grid-cols-[1fr_180px]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name">
              <Input value={identityName} onChange={(event) => setIdentityName(event.target.value)} placeholder="Ada Lovelace" />
            </Field>
            <Field label="ID — optional">
              <Input value={identityId} onChange={(event) => setIdentityId(event.target.value)} placeholder="S-104" className="font-mono" />
            </Field>
          </div>
          <div className="rounded-md bg-mark-mist/60 border border-mark/20 p-4 text-sm text-mark-deep flex items-center">
            Attempts are saved under this identity so My Results can find them later.
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {tests.map((test) => {
            const ready = keyComplete(test);
            const missing = missingKeyCount(test);
            const myAttempts = scans.filter((scan) => scan.testId === test.id && scanMatchesStudent(scan, {
              name: identityName || studentProfile.name,
              id: identityId || studentProfile.id,
            })).length;
            return (
              <div key={test.id} className="doc p-6 flex flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-ink truncate">{test.name || 'Untitled assessment'}</h3>
                    <p className="text-sm text-pencil mt-1">
                      {test.courseName || 'No course'} · {test.numQuestions} questions · {parseISO(test.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <Chip tone={ready ? 'mark' : 'red'}>{ready ? 'ready' : `${missing} key gaps`}</Chip>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-xs text-faint font-medium">
                    {myAttempts > 0 ? `${myAttempts} saved attempt${myAttempts === 1 ? '' : 's'}` : 'No attempts yet'}
                  </span>
                  <Button variant={ready ? 'solid' : 'outline'} onClick={() => chooseTest(test)} disabled={!ready} className="h-10">
                    {ready ? 'Start' : 'Needs answer key'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (!selectedTest) return null;

  if (stage === 'result' && submittedScan) {
    const resultQuestions = attemptQuestions(selectedTest, submittedScan, partialCredit);
    const missed = missedAttemptQuestions(selectedTest, submittedScan, partialCredit);
    return (
      <div className="p-6 lg:p-10 max-w-6xl mx-auto w-full flex-1">
        <PageHeader
          title={selectedTest.name || 'Assessment'}
          description={`${submittedScan.studentName} · ${parseISO(selectedTest.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`}
        >
          <Link to="/results" className="inline-flex items-center gap-2 border border-hairline-strong text-ink font-semibold text-sm px-4 h-10 rounded-md hover:border-ink transition-colors">My results</Link>
          <Button variant="outline" onClick={backToPick} className="h-10">Another assessment</Button>
          <Button variant="solid" onClick={() => { setResponses({}); setSubmittedScan(null); setStage('take'); }} className="h-10">Retake</Button>
        </PageHeader>

        <div className="doc p-8 mb-6 text-center">
          <p className="ledger-label">Your score</p>
          <p className="font-display text-6xl font-bold text-mark-deep mt-2">{submittedScan.percentage}%</p>
          <p className="font-mono text-sm text-pencil mt-2">{submittedScan.rawScore} / {submittedScan.maxScore} · grade {submittedScan.grade}</p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {(window as any).__iterraIntegrated && missed.length > 0 && (
              <Button variant="mist" icon="style" onClick={() => setReviewOpen(true)} className="h-10">Turn misses into review</Button>
            )}
            <Link to={`/results?scanId=${submittedScan.id}`} className="inline-flex items-center gap-2 border border-hairline-strong text-ink font-semibold text-sm px-5 h-10 rounded-md hover:border-ink transition-colors">
              Open in My Results
            </Link>
          </div>
        </div>

        <div className="doc overflow-hidden">
          <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">What to review</h3>
            <span className="ledger-label">{missed.length} missed · {resultQuestions.length - missed.length} correct</span>
          </div>
          {missed.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-pencil">Clean attempt — every keyed answer matched.</div>
          ) : (
            <ul className="divide-y divide-hairline">
              {missed.map((question) => (
                <li key={question.number} className="px-6 py-4 grid gap-3 md:grid-cols-[90px_1fr_auto] md:items-center">
                  <div>
                    <p className="font-mono text-xs text-faint">Q{question.number}</p>
                    <p className="text-sm font-semibold text-ink mt-0.5">{question.topic || FORMAT_LABELS[question.format as keyof typeof FORMAT_LABELS] || question.format}</p>
                  </div>
                  <div className="text-sm text-pencil">
                    You answered <span className="font-mono font-semibold text-red">{answerLabel(question.response, question.format)}</span>
                    {question.multi && <span className="text-faint"> · mark all that apply</span>}
                  </div>
                  <div className="text-sm">
                    <span className="ledger-label">Key</span>
                    <p className="font-mono font-semibold text-mark-deep mt-0.5">{answerLabel(question.answer, question.format)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {reviewOpen && (
          <AssessmentReview
            test={selectedTest}
            scans={[submittedScan]}
            scope="This attempt"
            courseId={courseKeyFor(selectedTest.courseName) || undefined}
            onClose={() => setReviewOpen(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto w-full flex-1">
      <PageHeader
        title={selectedTest.name || 'Assessment'}
        description={`${selectedTest.courseName ? `${selectedTest.courseName} · ` : ''}${parseISO(selectedTest.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} · ${selectedTest.numQuestions} questions`}
      >
        <Button variant="ghost" onClick={backToPick} className="h-10">Back</Button>
        <Button variant="solid" onClick={() => setConfirmSubmit(true)} disabled={unansweredCount === selectedTest.numQuestions} className="h-10">
          Submit attempt
        </Button>
      </PageHeader>

      <div className="doc px-6 py-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold text-ink">{answeredCount}/{selectedTest.numQuestions}</span>
          <div className="w-40 bg-hairline h-1.5 rounded-full overflow-hidden">
            <div className="h-full bg-mark rounded-full transition-all" style={{ width: `${selectedTest.numQuestions ? (answeredCount / selectedTest.numQuestions) * 100 : 0}%` }} />
          </div>
          <span className="text-xs text-faint">answered</span>
        </div>
        <p className="text-xs text-faint">Answers stay hidden until you submit. Blank questions count as missed.</p>
      </div>

      <div className="space-y-8">
        {ranges.map((range, rangeIndex) => (
          <section key={range.id} className="doc overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline bg-surface-container-low flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold">Section {rangeIndex + 1}</h3>
                <p className="text-xs text-pencil mt-0.5">{FORMAT_LABELS[range.format] || range.format} · questions {range.start}–{range.end}</p>
              </div>
              {isMultiple(range.format) && <Chip tone="neutral">mark all that apply</Chip>}
            </div>
            <div className="divide-y divide-hairline">
              {Array.from({ length: range.end - range.start + 1 }, (_, index) => range.start + index).map((questionNumber) => {
                const format = formats[questionNumber - 1] || range.format;
                const options = optionsFor(format);
                const multi = isMultiple(format);
                const response = responses[questionNumber] || '';
                const selected = response ? response.split(',').filter(Boolean) : [];
                return (
                  <div key={questionNumber} className="px-6 py-5">
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                      <div className="sm:w-28 shrink-0">
                        <p className="font-mono text-sm font-semibold text-ink">Question {questionNumber}</p>
                        {selectedTest.questionTopics?.[questionNumber] && (
                          <p className="text-[11px] text-faint mt-1">{selectedTest.questionTopics[questionNumber]}</p>
                        )}
                      </div>
                      <div className="flex-1">
                        {format === 'SA' ? (
                          <Input
                            value={response}
                            onChange={(event) => setResponses((previous) => ({ ...previous, [questionNumber]: event.target.value }))}
                            placeholder="Type your answer"
                            className="font-mono"
                          />
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {options.map((option) => {
                              const filled = selected.includes(option);
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  data-filled={filled}
                                  onClick={() => setOption(questionNumber, option, multi)}
                                  className="bubble font-mono font-semibold"
                                  style={{ width: 42, height: 42, fontSize: 15 }}
                                  title={multi ? `Toggle ${option}` : `Choose ${option}`}
                                >
                                  {option}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {multi && <p className="text-[11px] text-faint mt-2">Select every option that applies.</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="sticky bottom-4 z-20 mt-8 flex justify-end">
        <Button variant="solid" icon="check" onClick={() => setConfirmSubmit(true)} disabled={unansweredCount === selectedTest.numQuestions} className="h-12 px-8 shadow-xl">
          Submit attempt
        </Button>
      </div>

      {confirmSubmit && (
        <Modal
          onClose={() => setConfirmSubmit(false)}
          title="Submit this attempt?"
          subtitle={selectedTest.name}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmSubmit(false)}>Keep working</Button>
              <Button variant="solid" onClick={() => void submitAttempt()} disabled={submitting} className="px-6 h-10">
                {submitting ? 'Saving…' : 'Submit + grade'}
              </Button>
            </>
          }
        >
          <div className="px-6 py-5 text-sm text-ink leading-relaxed">
            {unansweredCount > 0
              ? `${unansweredCount} question${unansweredCount === 1 ? '' : 's'} will be left blank and count as missed.`
              : 'Every question has an answer. GradeStack will score it immediately.'}
          </div>
        </Modal>
      )}
    </div>
  );
}
