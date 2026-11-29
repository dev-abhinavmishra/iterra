import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStore, Scan, Test } from '../store';
import { attemptQuestions, missedAttemptQuestions, studentScans } from '../lib/student';
import { FORMAT_LABELS } from '../lib/grading';
import { courseKeyFor } from '../lib/iterra-adapter';
import { Button, Chip, EmptyState, Field, Icon, Input, Modal, PageHeader } from '../components/ui';
import { AssessmentReview } from './AssessmentReview';

function answerLabel(value: string | undefined, format: string): string {
  if (format === 'SA') return value?.trim() || '—';
  const clean = (value ?? '').split(',').map((item) => item.trim().toUpperCase()).filter(Boolean).sort().join(', ');
  return clean || '—';
}

function statusTone(status: string): 'mark' | 'red' | 'neutral' {
  if (status === 'correct') return 'mark';
  if (status === 'incorrect' || status === 'blank') return 'red';
  return 'neutral';
}

function statusLabel(status: string): string {
  if (status === 'partial') return 'partial';
  if (status === 'unkeyed') return 'no key';
  return status;
}

export function MyResults() {
  const location = useLocation();
  const tests = useStore((state) => state.tests);
  const scans = useStore((state) => state.scans);
  const studentProfile = useStore((state) => state.studentProfile);
  const setStudentProfile = useStore((state) => state.setStudentProfile);
  const partialCredit = useStore((state) => state.partialCredit);
  const user = useStore((state) => state.user);

  const fallbackName = user?.displayName || (user?.email ? user.email.split('@')[0] : '');
  const hasSavedProfile = Boolean(studentProfile.name || studentProfile.id);
  const [nameDraft, setNameDraft] = useState(studentProfile.name || fallbackName);
  const [idDraft, setIdDraft] = useState(studentProfile.id);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const requestedScanId = new URLSearchParams(location.search).get('scanId');

  useEffect(() => {
    if (requestedScanId) setSelectedScanId(requestedScanId);
  }, [requestedScanId]);

  const profile = hasSavedProfile
    ? studentProfile
    : { name: fallbackName, id: '' };
  const mine = useMemo(() => studentScans(scans, profile), [profile.name, profile.id, scans]); // eslint-disable-line react-hooks/exhaustive-deps
  const sorted = useMemo(() => [...mine].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), [mine]);
  const testById = useMemo(() => new Map(tests.map((test) => [test.id, test])), [tests]);
  const selectedScan = mine.find((scan) => scan.id === selectedScanId) || null;
  const selectedTest = selectedScan ? testById.get(selectedScan.testId) : undefined;

  const scored = sorted.filter((scan) => typeof scan.percentage === 'number');
  const average = scored.length ? Math.round((scored.reduce((sum, scan) => sum + scan.percentage, 0) / scored.length) * 10) / 10 : null;
  const best = scored.length ? Math.max(...scored.map((scan) => scan.percentage)) : null;

  const saveProfile = () => {
    setStudentProfile({ name: nameDraft, id: idDraft });
  };

  const missedFor = (scan: Scan, test?: Test) => (test ? missedAttemptQuestions(test, scan, partialCredit).length : null);

  return (
    <div className="p-6 lg:p-10 max-w-6xl mx-auto w-full flex-1">
      <PageHeader
        title="My results"
        description="Your attempts, scores, and the questions worth another look."
      >
        <Link to="/take" className="inline-flex items-center gap-2 bg-mark text-on-mark font-semibold text-sm px-5 h-10 rounded-md hover:bg-mark-deep transition-colors">
          <Icon name="quiz" size={18} /> Take an assessment
        </Link>
      </PageHeader>

      <div className="doc p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h3 className="font-display text-lg font-semibold">Your mark-book identity</h3>
            <p className="text-sm text-pencil mt-1 max-w-xl">
              {hasSavedProfile
                ? 'Results are matched to the name or ID saved here.'
                : 'Set this once so scanned sheets and digital attempts can be separated from a teacher\u2019s roster.'}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end w-full lg:w-[520px]">
            <Field label="Name">
              <Input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} placeholder="Your name" />
            </Field>
            <Field label="ID">
              <Input value={idDraft} onChange={(event) => setIdDraft(event.target.value)} placeholder="Optional" className="font-mono" />
            </Field>
            <Button variant="outline" onClick={saveProfile} className="h-10">Save</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Attempts', value: sorted.length },
          { label: 'Average', value: average == null ? '—' : `${average}%` },
          { label: 'Best', value: best == null ? '—' : `${best}%` },
          { label: 'Assessments', value: new Set(sorted.map((scan) => scan.testId)).size },
        ].map((stat) => (
          <div key={stat.label} className="doc p-5">
            <span className="ledger-label">{stat.label}</span>
            <p className="font-display text-3xl font-bold text-ink mt-2">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="doc overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline bg-surface-container-low flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">Attempts</h3>
          <span className="ledger-label">{sorted.length} on file</span>
        </div>
        {sorted.length === 0 ? (
          <EmptyState
            icon="fact_check"
            title="No results yet"
            body="Take a digital assessment or scan a sheet with your name on it. Results will collect here."
          >
            <Link to="/take" className="inline-flex items-center gap-2 px-6 py-2.5 bg-mark text-on-mark rounded-md font-semibold text-sm hover:bg-mark-deep transition-colors">
              <Icon name="quiz" size={18} /> Take an assessment
            </Link>
          </EmptyState>
        ) : (
          <ul className="divide-y divide-hairline">
            {sorted.map((scan) => {
              const test = testById.get(scan.testId);
              const missed = missedFor(scan, test);
              return (
                <li key={scan.id} className="px-6 py-4 flex flex-col md:flex-row md:items-center gap-4 hover:bg-surface-container-low transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-ink truncate">{test?.name || 'Unknown assessment'}</h4>
                      {scan.needsReview && <Chip tone="red">needs review</Chip>}
                      <Chip tone="neutral">{scan.source === 'digital' ? 'self-test' : scan.source === 'pdf' ? 'filled PDF' : 'scanned'}</Chip>
                    </div>
                    <p className="text-xs text-pencil mt-1">
                      {new Date(scan.createdAt || Date.now()).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      {scan.batchName ? ` · ${scan.batchName}` : ''}
                      {missed != null ? ` · ${missed} missed` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono text-lg font-semibold text-ink">{scan.percentage}%</p>
                      <p className="text-[11px] text-faint font-mono">{scan.rawScore}/{scan.maxScore} · {scan.grade}</p>
                    </div>
                    <Button variant="outline" onClick={() => setSelectedScanId(scan.id)} className="h-9 text-xs">Review</Button>
                    {test && (
                      <Link to={`/take?testId=${test.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-mark hover:text-mark-deep px-2 py-1">
                        Retake <Icon name="arrow_forward" size={14} />
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!reviewOpen && selectedScan && selectedTest && (
        <AttemptReviewModal
          scan={selectedScan}
          test={selectedTest}
          partialCredit={partialCredit}
          onClose={() => setSelectedScanId(null)}
          onCreateReview={() => setReviewOpen(true)}
        />
      )}

      {reviewOpen && selectedScan && selectedTest && (
        <AssessmentReview
          test={selectedTest}
          scans={[selectedScan]}
          scope="This attempt"
          courseId={courseKeyFor(selectedTest.courseName) || undefined}
          onClose={() => setReviewOpen(false)}
        />
      )}
    </div>
  );
}

function AttemptReviewModal({ scan, test, partialCredit, onClose, onCreateReview }: {
  scan: Scan;
  test: Test;
  partialCredit: boolean;
  onClose: () => void;
  onCreateReview: () => void;
}) {
  const questions = attemptQuestions(test, scan, partialCredit);
  const missed = missedAttemptQuestions(test, scan, partialCredit);
  return (
    <Modal
      onClose={onClose}
      title={test.name || 'Attempt review'}
      subtitle={`${scan.studentName} · ${scan.percentage}% · ${scan.grade}`}
      wide
      footer={
        <>
          {!(scan.needsReview) && missed.length > 0 && (window as any).__iterraIntegrated && (
            <Button variant="mist" icon="style" onClick={onCreateReview} className="mr-auto h-10">Turn misses into review</Button>
          )}
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className="p-6">
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="doc p-4 text-center"><span className="ledger-label">Score</span><p className="font-display text-2xl font-bold text-ink mt-1">{scan.rawScore}/{scan.maxScore}</p></div>
          <div className="doc p-4 text-center"><span className="ledger-label">Percent</span><p className="font-display text-2xl font-bold text-ink mt-1">{scan.percentage}%</p></div>
          <div className="doc p-4 text-center"><span className="ledger-label">Missed</span><p className="font-display text-2xl font-bold text-ink mt-1">{missed.length}</p></div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {questions.map((question) => (
            <div key={question.number} className="doc p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-faint">Question {question.number}</p>
                  <p className="text-sm font-semibold text-ink mt-0.5">{question.topic || FORMAT_LABELS[question.format as keyof typeof FORMAT_LABELS] || question.format}</p>
                </div>
                <Chip tone={statusTone(question.status)}>{statusLabel(question.status)}</Chip>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="ledger-label">You</span>
                  <p className="font-mono font-semibold text-ink mt-1">{answerLabel(question.response, question.format)}</p>
                </div>
                <div>
                  <span className="ledger-label">Key</span>
                  <p className="font-mono font-semibold text-mark-deep mt-1">{answerLabel(question.answer, question.format)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
