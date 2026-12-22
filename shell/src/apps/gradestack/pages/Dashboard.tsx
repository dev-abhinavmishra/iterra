import { Link, useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useStore } from '../store';
import { generatePDF } from '../lib/pdfGenerator';
import { Icon, BubbleMark } from '../components/ui';
import { DueCardsChip, DossierChip } from '../components/terrain';
import { studentScans } from '../lib/student';
import { AtlasMasthead } from '../../../mosaic/AtlasMasthead';

const steps = [
  { icon: 'quiz', title: 'Choose a practice sheet', body: 'Pick an assessment already on the desk, or build a fresh bubble sheet for tonight\u2019s review.' },
  { icon: 'edit_note', title: 'Answer it your way', body: 'Take it digitally for an instant score, or print the PDF and scan the finished sheet.' },
  { icon: 'fact_check', title: 'Review the misses', body: 'See the questions you missed and turn weak spots into flashcards or a study block.' },
];

export function Dashboard({ onMenuClick }: { onMenuClick?: () => void }) {
  const tests = useStore(state => state.tests);
  const scans = useStore(state => state.scans);
  const studentProfile = useStore(state => state.studentProfile);
  const user = useStore(state => state.user);
  const navigate = useNavigate();

  const fallbackName = user?.displayName || (user?.email ? user.email.split('@')[0] : '');
  const profile = studentProfile.name || studentProfile.id
    ? studentProfile
    : { name: fallbackName, id: '' };
  const ownScans = studentScans(scans, profile);

  const pendingReview = ownScans.filter(s => s.needsReview);
  const gradedScans = ownScans.length - pendingReview.length;

  // Personal score trend across recent assessments
  const recentTestsWithScans = tests
    .map(test => {
      const testScans = ownScans.filter(s => s.testId === test.id);
      const avg = testScans.length > 0 ? testScans.reduce((acc, s) => acc + s.percentage, 0) / testScans.length : null;
      return { ...test, avg, scanned: testScans.length };
    })
    .filter(t => t.avg !== null)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-6);

  const mostRecent = tests[0];
  const hasWork = tests.length > 0 || ownScans.length > 0;

  /* The register stats ride inside the painted desk banner — one band, no
     separate app header underneath it. */
  const registerStats = hasWork && (
    <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
      <span className="text-[11px] tracking-wide text-[#cfdccf]">
        {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-mono text-sm font-semibold text-[#f6efda]">{tests.length}</span>
        <span className="text-[10px] uppercase tracking-[0.14em] text-[#d9c690]">assessment{tests.length === 1 ? '' : 's'}</span>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span className="font-mono text-sm font-semibold text-[#f6efda]">{ownScans.length}</span>
        <span className="text-[10px] uppercase tracking-[0.14em] text-[#d9c690]">attempt{ownScans.length === 1 ? '' : 's'}</span>
      </span>
      {pendingReview.length > 0 && (
        <Link to="/results" className="flex items-baseline gap-1.5 group">
          <span className="font-mono text-sm font-semibold text-[#f0a58f] group-hover:underline">{pendingReview.length}</span>
          <span className="text-[10px] uppercase tracking-[0.14em] text-[#f0a58f]">to review</span>
        </Link>
      )}
    </div>
  );

  return (
    <>
      <div className="flex items-center gap-1 px-3 md:px-6 lg:px-10 max-w-7xl mx-auto w-full">
        <AtlasMasthead
          compact
          object="grid"
          place="gradestack"
          title="Practice Desk"
          sub="Take assessments, scan answer sheets, and review your misses."
          actions={registerStats || undefined}
          className="grade-banner min-w-0"
        />
        <button type="button" aria-label="Assessment menu" onClick={onMenuClick}
          className="md:hidden shrink-0 p-3 text-ink"><Menu size={20} /></button>
      </div>
    <div className="p-6 lg:p-10 !pt-3 max-w-6xl mx-auto w-full flex-1">
      {tests.length === 0 ? (
        /* First-run — the workflow, honestly described */
        <div className="doc overflow-hidden">
          <div className="p-5 sm:p-8 border-b border-hairline">
            <BubbleMark size={9} className="text-mark mb-6" />
            <h3 className="text-headline-md max-w-md">Build your first practice sheet</h3>
            <p className="text-pencil mt-2 max-w-lg">
              Set up an answer key, then take the test online or scan your completed sheet. Review missed questions after each attempt.
            </p>
            <div className="flex flex-wrap gap-3 mt-7">
              <Link to="/builder" className="inline-flex items-center gap-2 bg-mark text-on-mark font-semibold text-sm px-5 py-2.5 rounded-md hover:bg-mark-deep transition-colors">
                <Icon name="add" size={18} /> Build practice sheet
              </Link>
              <Link to="/take" className="inline-flex items-center gap-2 border border-hairline-strong text-ink font-semibold text-sm px-5 py-2.5 rounded-md hover:border-ink transition-colors">
                <Icon name="quiz" size={18} /> Take an assessment
              </Link>
              <button
                onClick={() => navigate('/builder', { state: { importPdf: true } })}
                className="inline-flex items-center gap-2 border border-hairline-strong text-ink font-semibold text-sm px-5 py-2.5 rounded-md hover:border-ink transition-colors"
              >
                <Icon name="upload_file" size={18} /> Restore sheet
              </button>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline">
            {steps.map((s, i) => (
              <div key={s.title} className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-mono text-xs font-semibold text-faint">{i + 1}.</span>
                  <Icon name={s.icon} size={20} className="text-mark" />
                  <h4 className="font-semibold text-ink text-sm">{s.title}</h4>
                </div>
                <p className="text-sm text-pencil leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Assessment ledger */}
          <div className="lg:col-span-2 doc overflow-hidden">
            <div className="px-6 py-4 border-b border-hairline flex justify-between items-center">
              <h3 className="text-headline-sm">Recent Assessments</h3>
              <Link to="/history" className="text-sm font-semibold text-mark hover:text-mark-deep flex items-center gap-1">
                All tests <Icon name="arrow_forward" size={16} />
              </Link>
            </div>
            <div className="overflow-x-auto table-scroll">
              <table className="assessment-ledger w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline text-pencil">
                    <th className="ledger-label py-3 px-6 font-semibold">Assessment</th>
                    <th className="ledger-label py-3 px-4 font-semibold">Date</th>
                    <th className="ledger-label py-3 px-4 font-semibold">Items</th>
                    <th className="ledger-label py-3 px-4 font-semibold">Key</th>
                    <th className="ledger-label py-3 px-6 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {tests.slice(0, 6).map(test => {
                    const keyCount = Object.keys(test.answerKey || {}).length;
                    return (
                      <tr key={test.id} className="border-b last:border-0 border-hairline hover:bg-surface-container-low transition-colors group">
                        <td className="py-3.5 px-6">
                          <Link to={`/analytics?testId=${test.id}`} className="font-semibold text-ink hover:text-mark transition-colors">
                            {test.name}
                          </Link>
                          {test.courseName && <span className="block text-xs text-pencil mt-0.5">{test.courseName}</span>}
                          <span className="block mt-1"><DueCardsChip courseName={test.courseName} /> <DossierChip courseName={test.courseName} /></span>
                        </td>
                        <td data-label="Date" className="py-3.5 px-4 text-pencil whitespace-nowrap">
                          {new Date(test.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </td>
                        <td data-label="Items" className="py-3.5 px-4">
                          <span className="font-mono text-xs text-pencil">{test.numQuestions}</span>
                        </td>
                        <td data-label="Key" className="py-3.5 px-4">
                          {keyCount > 0 ? (
                            <span className="font-mono text-xs text-mark-deep">{keyCount}/{test.numQuestions}</span>
                          ) : (
                            <span className="text-xs text-red font-medium">not set</span>
                          )}
                        </td>
                        <td className="py-3.5 px-6">
                          <div className="flex items-center justify-end gap-1 sm:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                            <Link to={`/take?testId=${test.id}`} className="p-1.5 text-pencil hover:text-mark hover:bg-mark-mist rounded-md transition-colors" title="Take test">
                              <Icon name="quiz" size={17} />
                            </Link>
                            <Link to={`/scan?testId=${test.id}`} className="p-1.5 text-pencil hover:text-mark hover:bg-mark-mist rounded-md transition-colors" title="Grade my sheet">
                              <Icon name="document_scanner" size={17} />
                            </Link>
                            <Link to="/builder" state={{ editingTestId: test.id }} className="p-1.5 text-pencil hover:text-mark hover:bg-mark-mist rounded-md transition-colors" title="Edit">
                              <Icon name="edit" size={17} />
                            </Link>
                            <button onClick={() => generatePDF(test)} className="p-1.5 text-pencil hover:text-mark hover:bg-mark-mist rounded-md transition-colors" title="Download practice sheet">
                              <Icon name="download" size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {mostRecent && (
              <div className="px-6 py-3 border-t border-hairline bg-surface-container-low flex items-center justify-between">
                <span className="text-xs text-pencil">
                  Latest: <span className="font-semibold text-ink">{mostRecent.name}</span>
                </span>
                <Link to={`/take?testId=${mostRecent.id}`} className="text-xs font-semibold text-mark hover:text-mark-deep">
                  Take it again
                </Link>
              </div>
            )}
          </div>

          {/* Right rail — trend + review queue */}
          <div className="flex flex-col gap-6">
            <div className="doc p-6">
              <h3 className="font-display text-lg font-semibold mb-1">Your Average</h3>
              {recentTestsWithScans.length > 0 && <p className="text-sm text-pencil mb-6">Across your last {recentTestsWithScans.length} assessment{recentTestsWithScans.length === 1 ? '' : 's'}</p>}

              <div className="relative h-[180px] border-b border-l border-hairline-strong">
                <div className="absolute -left-7 top-0 h-full flex flex-col justify-between text-[10px] text-faint font-mono py-0.5">
                  <span>100</span><span>50</span><span>0</span>
                </div>
                {recentTestsWithScans.length < 2 ? (
                  <div className="absolute inset-0 flex items-center justify-center text-center text-faint text-sm px-6">
                    Complete two assessments to see a trend.
                  </div>
                ) : (
                  <svg className="absolute inset-0 w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 100">
                    <path
                      d={`M 0 100 ${recentTestsWithScans.map((t, i) => `L ${(i / (recentTestsWithScans.length - 1)) * 100} ${100 - (t.avg as number)}`).join(' ')} L 100 100 Z`}
                      fill="var(--color-mark)"
                      opacity="0.08"
                    />
                    <polyline
                      fill="none"
                      points={recentTestsWithScans.map((t, i) => `${(i / (recentTestsWithScans.length - 1)) * 100},${100 - (t.avg as number)}`).join(' ')}
                      stroke="var(--color-mark)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    {recentTestsWithScans.map((t, i) => (
                      <circle
                        key={t.id}
                        cx={(i / (recentTestsWithScans.length - 1)) * 100}
                        cy={100 - (t.avg as number)}
                        r="4"
                        className="fill-form stroke-mark cursor-pointer"
                        strokeWidth="2.5"
                      >
                        <title>{t.name}: {Math.round(t.avg as number)}% avg · {t.scanned} attempt{t.scanned === 1 ? '' : 's'}</title>
                      </circle>
                    ))}
                  </svg>
                )}
              </div>
              <div className="flex justify-between text-[10px] text-faint font-mono mt-2 px-1">
                {recentTestsWithScans.length >= 2
                  ? recentTestsWithScans.map((t, i) => <span key={t.id} title={t.name}>T{i + 1}</span>)
                  : <span />}
              </div>
            </div>

            {/* Review queue — the sheets that still need a human */}
            <div className="doc overflow-hidden">
              <div className="px-5 py-3.5 border-b border-hairline flex justify-between items-center">
                <h3 className="font-display text-lg font-semibold">Needs a Look</h3>
                {pendingReview.length > 0 && (
                  <span className="font-mono text-xs font-semibold text-red">{pendingReview.length}</span>
                )}
              </div>
              {pendingReview.length === 0 ? (
                <div className="px-5 py-6 text-sm text-pencil">
                  {gradedScans > 0 ? 'Every attempt is clean. Nothing needs a second look.' : 'Attempts the reader can\u2019t make out land here for a manual check.'}
                </div>
              ) : (
                <ul className="divide-y divide-hairline max-h-64 overflow-y-auto">
                  {pendingReview.slice(0, 8).map(scan => (
                    <li key={scan.id}>
                      <Link
                        to={`/results?scanId=${scan.id}`}
                        className="flex items-center gap-3 px-5 py-3 hover:bg-red-mist/40 transition-colors"
                      >
                        <Icon name="error" size={18} className="text-red shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{scan.studentName}</p>
                          <p className="text-xs text-pencil">ID {scan.studentId}</p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-red">{scan.percentage}%</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Link to="/scan" className="doc p-5 flex items-center justify-between group hover:border-mark transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-md bg-mark-mist text-mark-deep flex items-center justify-center">
                  <Icon name="document_scanner" size={22} />
                </span>
                <div>
                  <p className="font-semibold text-ink text-sm">Grade my sheet</p>
                  <p className="text-xs text-pencil">Photo or filled PDF</p>
                </div>
              </div>
              <Icon name="arrow_forward" size={18} className="text-faint group-hover:text-mark transition-colors" />
            </Link>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
