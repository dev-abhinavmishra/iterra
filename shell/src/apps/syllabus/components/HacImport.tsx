import { useMemo, useState } from 'react';
import { useFolio } from '../store';
import { hacIdentity, parseHac, type HacRow } from '../lib/hacImport';
import { isoAtTime } from '../lib/utils';
import { nextCourseColor } from '../lib/colors';
import type { Course } from '../lib/types';

function suggested(course: string, courses: Course[]): string {
  const normalized = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const code = course.split(/\s+-\s+/)[0];
  const matches = courses.filter(c => normalized(c.code) === normalized(code) || normalized(c.name) === normalized(course));
  return matches.length === 1 ? matches[0].id : '';
}

export function HacImport() {
  const s = useFolio();
  const courses = useMemo(() => Object.values(s.courses).filter(c => !c.archived), [s.courses]);
  const currentCourses = courses.filter(c => c.termId === s.activeTermId);
  const otherCourses = courses.filter(c => c.termId !== s.activeTermId);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [rows, setRows] = useState<HacRow[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [period, setPeriod] = useState<'' | '1' | '2' | '3' | '4'>('');
  const [busy, setBusy] = useState(false);
  const [newNames, setNewNames] = useState<Record<string, string>>({});
  const [categoryWeights, setCategoryWeights] = useState<Record<string, Record<string, number>>>({});
  const [targetTermId, setTargetTermId] = useState(s.activeTermId ?? '');
  const [creatingTerm, setCreatingTerm] = useState(false);
  const [termName, setTermName] = useState('');
  const [termStart, setTermStart] = useState('');
  const [termEnd, setTermEnd] = useState('');
  const [showRows, setShowRows] = useState(false);
  const names = [...new Set(rows.map(row => row.course))];
  const invalidRows = rows.map((row, index) => ({ row, index, problems: [
    !row.title.trim() && 'assignment name', !row.category.trim() && 'category', !row.due && 'due date',
    !Number.isFinite(row.score) && 'score', row.score < 0 && 'non-negative score',
    row.total !== null && (!Number.isFinite(row.total) || row.total <= 0) && 'possible points',
    row.assignmentWeight !== undefined && (!Number.isFinite(row.assignmentWeight) || row.assignmentWeight < 0) && 'item weight',
  ].filter(Boolean) as string[] })).filter(item => item.problems.length);
  const review = (source: string) => {
    const parsed = parseHac(source);
    setRows(parsed.rows);
    setCategoryWeights(parsed.categoryWeights);
    setMapping(Object.fromEntries([...new Set(parsed.rows.map(row => row.course))].map(name => [name, suggested(name, currentCourses)])));
    setNotice(parsed.rows.length ? `Found ${parsed.rows.length} assignments. Match each course and review any flagged rows before importing.${parsed.skipped ? ` ${parsed.skipped} row${parsed.skipped === 1 ? ' needs' : 's need'} review.` : ''}` : 'No scored HAC rows found. Copy the course heading and assignment table together, including column headings.');
  };
  const loadPdf = async (file: File) => {
    setBusy(true); setRows([]);
    try {
      const { readHacPdf } = await import('../lib/hacPdf');
      const parsed = await readHacPdf(file, setNotice);
      setRows(parsed.rows);
      setCategoryWeights(parsed.categoryWeights);
      setText(parsed.text);
      setMapping(Object.fromEntries([...new Set(parsed.rows.map(row => row.course))].map(name => [name, suggested(name, currentCourses)])));
      setNotice(parsed.rows.length ? `Found ${parsed.rows.length} assignments. ${parsed.skipped ? `${parsed.skipped} row${parsed.skipped === 1 ? ' needs' : 's need'} review below. ` : ''}${parsed.usedOcr ? 'OCR can make mistakes; check names, scores and dates against the PDF.' : 'Review the course matches.'}` : 'No scored HAC rows could be read. Try pasting the original tables.');
    } catch { setNotice('Could not read this PDF. Check your connection to the app, or try pasting the table from HAC.'); }
    finally { setBusy(false); }
  };
  const commit = () => {
    if (!targetTermId || !period || names.some(name => !mapping[name])) return;
    const courseIds: Record<string, string> = {};
    for (const name of names) {
      if (mapping[name] === 'new') {
        const [code, ...rest] = name.split(/\s+-\s+/);
        courseIds[name] = s.addCourse({ code, name: newNames[name]?.trim() || rest.join(' - ') || name, color: nextCourseColor(Object.values(useFolio.getState().courses).map(course => course.color)), termId: targetTermId }).id;
      } else courseIds[name] = mapping[name];
    }
    for (const name of names) {
      const importedWeights = categoryWeights[name];
      const course = useFolio.getState().courses[courseIds[name]];
      const settings = course.hacGradeSettings?.[period];
      if (importedWeights && Object.keys(importedWeights).length && !Object.keys(settings?.weights ?? {}).length) {
        s.updateCourse(course.id, { hacGradeSettings: { ...course.hacGradeSettings, [period]: { ...settings, weights: importedWeights } } });
      }
    }
    const existing = new Map(Object.values(s.commitments).filter(c => c.hacGrade && String(c.hacGrade.gradingPeriod ?? '') === period).map(c => [hacIdentity(c.courseId, { title: c.title, due: c.hacGrade!.due, category: c.hacGrade!.category }), c]));
    let enriched = 0;
    const drafts = rows.flatMap(row => {
      const courseId = courseIds[row.course];
      const identity = hacIdentity(courseId, row);
      const prior = existing.get(identity);
      if (existing.has(identity)) {
        const hasWeightedDetail = row.weightedScore !== undefined && row.weightedTotal !== undefined;
        if (prior && (hasWeightedDetail || row.assignmentWeight !== undefined)) {
          const updatedPercent = row.total === null ? null : row.score / row.total * 100;
          s.updateCommitment(prior.id, { grade: updatedPercent !== null && updatedPercent <= 100 ? Math.round(updatedPercent * 100) / 100 : undefined, hacGrade: {
            ...prior.hacGrade!, score: row.score, total: row.total,
            assignmentWeight: row.assignmentWeight ?? prior.hacGrade?.assignmentWeight ?? 1,
            ...(hasWeightedDetail ? { weightedScore: row.weightedScore, weightedTotal: row.weightedTotal } : {}),
          } });
          enriched++;
        }
        return [];
      }
      existing.set(identity, undefined as unknown as NonNullable<typeof prior>);
      const percent = row.total === null ? null : row.score / row.total * 100;
      return [{ courseId, title: row.title, type: 'assignment' as const, dueAt: isoAtTime(row.due, '23:59'), weight: 0, estimatedMinutes: 0, status: 'done' as const,
        grade: percent !== null && percent <= 100 ? Math.round(percent * 100) / 100 : undefined,
        importedFrom: 'hac' as const,
        hacGrade: { score: row.score, total: row.total, category: row.category, due: row.due, assignmentWeight: row.assignmentWeight ?? 1, weightedScore: row.weightedScore, weightedTotal: row.weightedTotal, gradingPeriod: Number(period) as 1 | 2 | 3 | 4 } }];
    });
    s.addCommitments(drafts);
    setRows([]);
    setNotice(`Imported ${drafts.length} assignments; updated detailed weights on ${enriched} existing assignments; skipped ${rows.length - drafts.length - enriched} repeats.`);
  };
  const createImportTerm = () => {
    if (!termName.trim() || !termStart || !termEnd || termStart > termEnd) return;
    const term = s.createTerm({ name: termName.trim(), startDate: termStart, endDate: termEnd, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' });
    setTargetTermId(term.id);
    setCreatingTerm(false);
  };
  return <section className="hac-import">
    <div className="hac-import-head"><div><p className="kicker">HOME ACCESS CENTER</p><h2 className="slab text-xl">Bring in your grades</h2><p>Paste your HAC assignment tables or choose a PDF, including scanned reports. Review the results before importing.</p></div>
      <button className="btn btn--ghost" type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Close' : 'Import grades'}</button></div>
    {open && <div className="hac-import-body">
      <label htmlFor="hac-paste">Copy the course headings and assignment tables from HAC</label>
      <textarea id="hac-paste" rows={6} value={text} onChange={e => { setText(e.target.value); setRows([]); setNotice(''); }} placeholder="Paste your grades here…" />
      <div className="hac-import-actions"><button className="btn" type="button" onClick={() => review(text)}>Review pasted grades</button><label className="hac-file">Choose PDF<input disabled={busy} type="file" accept="application/pdf,.pdf" onChange={e => { const file = e.target.files?.[0]; if (file) void loadPdf(file); e.currentTarget.value = ''; }} /></label></div>
      <p className="hac-import-help">Processed on this device. No HAC password is needed. OCR can make mistakes; check the preview carefully.</p>
      {notice && <p role="status" className="hac-import-notice">{notice}</p>}
      {rows.length > 0 && <div className="hac-review"><label>Save new courses to<select value={targetTermId} onChange={e => setTargetTermId(e.target.value)}><option value="">Choose a Planning term</option>{Object.values(s.terms).map(term => <option key={term.id} value={term.id}>{term.name}</option>)}</select></label>{!creatingTerm ? <button type="button" className="hac-add-row" onClick={() => setCreatingTerm(true)}>Create a term for this report</button> : <div className="hac-new-term"><label>Term name<input value={termName} onChange={e => setTermName(e.target.value)} placeholder="Fall 2026" /></label><label>Starts<input type="date" value={termStart} onChange={e => setTermStart(e.target.value)} /></label><label>Ends<input type="date" value={termEnd} onChange={e => setTermEnd(e.target.value)} /></label><button type="button" className="hac-add-row" disabled={!termName.trim() || !termStart || !termEnd || termStart > termEnd} onClick={createImportTerm}>Create and use term</button><button type="button" className="hac-add-row" onClick={() => setCreatingTerm(false)}>Cancel</button></div>}<label>Grading period for this report<select value={period} onChange={e => setPeriod(e.target.value as typeof period)}><option value="">Choose a period</option><option value="1">Period 1 · Semester 1</option><option value="2">Period 2 · Semester 1</option><option value="3">Period 3 · Semester 2</option><option value="4">Period 4 · Semester 2</option></select></label><h3>Review course matches</h3>
        {!courses.length && <p>No courses are available in Planning yet. Choose “Create a new course” below to add one from this report.</p>}
        {names.map(name => <div key={name}><label><span>{name} <small>· {rows.filter(row => row.course === name).length} assignments{categoryWeights[name] && ` · category weights found: ${Object.entries(categoryWeights[name]).map(([category, weight]) => `${category} ${weight}%`).join(', ')}`}</small></span><select value={mapping[name] ?? ''} onChange={e => setMapping({ ...mapping, [name]: e.target.value })}><option value="">Choose a course</option>{currentCourses.length > 0 && <optgroup label="Current Planning term">{currentCourses.map(c => <option value={c.id} key={c.id}>{[c.code, c.name].filter(Boolean).join(' · ')}</option>)}</optgroup>}{otherCourses.length > 0 && <optgroup label="Other Planning terms">{otherCourses.map(c => <option value={c.id} key={c.id}>{[c.code, c.name].filter(Boolean).join(' · ')} — {s.terms[c.termId]?.name || 'Other term'}</option>)}</optgroup>}<option value="new">Create a new course</option></select></label>{otherCourses.some(c => c.id === mapping[name]) && <p>These grades will be saved to the course’s existing Planning term.</p>}{mapping[name] === 'new' && <label>New course name<input value={newNames[name] ?? name.split(/\s+-\s+/).slice(1).join(' - ')} onChange={e => setNewNames({ ...newNames, [name]: e.target.value })} /></label>}<button className="hac-add-row" type="button" onClick={() => setRows(old => [...old, { course: name, title: '', category: '', due: '', score: NaN, total: null }])}>Add a missed assignment</button></div>)}
        {invalidRows.length > 0 && <div className="hac-review-needed" role="status"><strong>{invalidRows.length} assignment{invalidRows.length === 1 ? '' : 's'} need{invalidRows.length === 1 ? 's' : ''} review</strong><ul>{invalidRows.map(({ row, index, problems }) => <li key={index}><button type="button" onClick={() => { setShowRows(true); requestAnimationFrame(() => document.getElementById(`hac-row-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })); }}>Review {row.title.trim() || `assignment ${index + 1}`} · {row.course}</button><span>Check {problems.join(', ')}.</span></li>)}</ul></div>}<details open={showRows} onToggle={e => setShowRows(e.currentTarget.open)}><summary>Review and edit {rows.length} assignments</summary><div className="hac-rows">{rows.map((row, i) => <div id={`hac-row-${i}`} key={i} className={`hac-review-row${invalidRows.some(item => item.index === i) ? ' needs-review' : ''}`}><span>{row.course}{row.assignmentWeight !== undefined && ` · assignment weight ${row.assignmentWeight}`}{invalidRows.some(item => item.index === i) && <strong> · Needs review: {invalidRows.find(item => item.index === i)?.problems.join(', ')}</strong>}</span><label>Assignment<input value={row.title} onChange={e => setRows(old => old.map((r, n) => n === i ? { ...r, title: e.target.value } : r))} /></label><label>Category<input value={row.category} onChange={e => setRows(old => old.map((r, n) => n === i ? { ...r, category: e.target.value } : r))} /></label><label>Due<input type="date" value={row.due} onChange={e => setRows(old => old.map((r, n) => n === i ? { ...r, due: e.target.value } : r))} /></label><label>Score<input type="number" min="0" value={Number.isFinite(row.score) ? row.score : ''} onChange={e => setRows(old => old.map((r, n) => n === i ? { ...r, score: e.target.value === '' ? NaN : Number(e.target.value), weightedScore: r.assignmentWeight === undefined ? r.weightedScore : Number(e.target.value) * r.assignmentWeight } : r))} /></label><label>Possible<input type="number" min="0.01" value={row.total ?? ''} placeholder="N/A" onChange={e => setRows(old => old.map((r, n) => n === i ? { ...r, total: e.target.value === '' ? null : Number(e.target.value), weightedTotal: r.assignmentWeight === undefined ? r.weightedTotal : Number(e.target.value) * r.assignmentWeight } : r))} /></label><label>Item weight<input type="number" min="0" step="any" value={row.assignmentWeight ?? ''} placeholder="1" onChange={e => setRows(old => old.map((r, n) => { if (n !== i) return r; const weight = e.target.value === '' ? undefined : Number(e.target.value); return { ...r, assignmentWeight: weight, weightedScore: weight === undefined ? undefined : r.score * weight, weightedTotal: weight === undefined || r.total === null ? undefined : r.total * weight }; }))} /></label><button type="button" onClick={() => setRows(old => old.filter((_, n) => n !== i))}>Remove</button></div>)}</div></details>
        <button type="button" className="btn" disabled={busy || !targetTermId || !period || names.some(name => !mapping[name]) || invalidRows.length > 0} onClick={commit}>Import assignments</button></div>}
    </div>}
  </section>;
}
