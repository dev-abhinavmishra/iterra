import { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useWorkbench } from '../store';
import type { CourseColor, Rubric } from '../lib/types';
import { exportProblemSet } from '../lib/backup';
import { uid } from '../lib/utils';
import { Download, FileUp, Plus, Trash2 } from 'lucide-react';
import {
  SettingsButton,
  SettingsCard,
  SettingsCollapsible,
  SettingsConfirm,
  SettingsField,
  SettingsInput,
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
  SettingsSelect,
  SettingsTextarea,
} from '../../../settings/kit';

const COLORS: CourseColor[] = ['oxblood', 'hunter', 'navy', 'ochre', 'plum', 'teal', 'slate', 'rust'];

export function SettingsView() {
  const settings = useWorkbench((s) => s.settings);
  const updateSettings = useWorkbench((s) => s.updateSettings);
  const courses = useWorkbench(useShallow((s) => Object.values(s.courses)));
  const addCourse = useWorkbench((s) => s.addCourse);
  const archiveCourse = useWorkbench((s) => s.archiveCourse);
  const rubrics = useWorkbench(useShallow((s) => Object.values(s.rubrics)));
  const addRubric = useWorkbench((s) => s.addRubric);
  const deleteRubric = useWorkbench((s) => s.deleteRubric);
  const problems = useWorkbench((s) => s.problems);
  const exportJSON = useWorkbench((s) => s.exportJSON);
  const importJSON = useWorkbench((s) => s.importJSON);
  const resetWorkbench = useWorkbench((s) => s.resetWorkbench);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [rubricTitle, setRubricTitle] = useState('');
  const [rubricCriteria, setRubricCriteria] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const download = (text: string, filename: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const urlFields: [keyof typeof settings, string][] = [
    ['timerBaseUrl', 'Timer'],
    ['inkBaseUrl', 'Ink'],
    ['modularBaseUrl', 'Modular AI'],
    ['flashcardsBaseUrl', 'Flashcards'],
    ['syllabusBaseUrl', 'Syllabus'],
    ['gradestackBaseUrl', 'GradeStack'],
  ];

  return (
    <SettingsPanel>
      <SettingsSection title="Workbench">
        <SettingsRows>
          <SettingsRow title="Motion" hint="Control whether Proof animates.">
            <SettingsSelect
              aria-label="Motion"
              className="w-36"
              value={settings.motion}
              onChange={(e) => updateSettings({ motion: e.target.value as 'full' | 'reduced' })}
            >
              <option value="full">Full</option>
              <option value="reduced">Reduced</option>
            </SettingsSelect>
          </SettingsRow>
          <SettingsRow title="Default session minutes" hint="How long a new practice session runs.">
            <SettingsInput
              aria-label="Default session minutes"
              type="number"
              min={5}
              max={180}
              className="w-24 text-center font-mono"
              value={settings.defaultSessionMinutes}
              onChange={(e) => updateSettings({ defaultSessionMinutes: Number(e.target.value) || 30 })}
            />
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Advanced">
        <SettingsCollapsible
          title="Connected app links"
          hint="Used for evidence links and hints. Leave the defaults unless a sibling app lives somewhere else."
        >
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {urlFields.map(([k, label]) => (
              <SettingsField key={k} label={label}>
                <SettingsInput
                  className="font-mono !text-[11.5px]"
                  value={settings[k]}
                  onChange={(e) => updateSettings({ [k]: e.target.value })}
                />
              </SettingsField>
            ))}
          </div>
        </SettingsCollapsible>
      </SettingsSection>

      <SettingsSection title="Courses" hint="Problems file under these courses.">
        <SettingsRows>
          {courses.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 text-[13px]">
              <span className="min-w-0">
                <span className="font-mono font-semibold text-[var(--color-ink)]">{c.code}</span>
                <span className="text-[var(--color-mute)]"> — {c.name}</span>
                {c.archived && <em className="ml-1 text-[var(--color-faint)]">(archived)</em>}
              </span>
              <SettingsButton variant="ghost" size="xs" onClick={() => archiveCourse(c.id, !c.archived)}>
                {c.archived ? 'Restore' : 'Archive'}
              </SettingsButton>
            </div>
          ))}
          {!courses.length && (
            <div className="px-4 py-3 text-[12px] text-[var(--color-faint)]">No courses yet.</div>
          )}
          <div className="flex flex-wrap items-end gap-2 px-4 py-3">
            <SettingsField label="Code" className="w-32">
              <SettingsInput
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="PHYS201"
              />
            </SettingsField>
            <SettingsField label="Name" className="w-full sm:w-64">
              <SettingsInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mechanics"
              />
            </SettingsField>
            <SettingsButton
              variant="primary"
              icon={<Plus className="h-3.5 w-3.5" />}
              disabled={!code.trim()}
              onClick={() => {
                addCourse({
                  code: code.trim().toUpperCase(),
                  name: name.trim() || code.trim(),
                  color: COLORS[Object.keys(courses).length % COLORS.length],
                });
                setCode('');
                setName('');
              }}
            >
              Add
            </SettingsButton>
          </div>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Rubrics" hint="Structured self-check for open work. Levels are missing, partial, or met.">
        <SettingsRows>
          <div className="p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <SettingsField label="New rubric title">
                <SettingsInput
                  value={rubricTitle}
                  onChange={(e) => setRubricTitle(e.target.value)}
                  placeholder="Proof quality"
                />
              </SettingsField>
              <SettingsField label="Criteria — one per line">
                <SettingsTextarea
                  rows={3}
                  value={rubricCriteria}
                  onChange={(e) => setRubricCriteria(e.target.value)}
                  placeholder={'correct method chosen\nsteps justified\nanswer stated with units'}
                />
              </SettingsField>
            </div>
            <div className="mt-3">
              <SettingsButton
                variant="primary"
                icon={<Plus className="h-3.5 w-3.5" />}
                disabled={!rubricTitle.trim() || !rubricCriteria.trim()}
                onClick={() => {
                  addRubric({
                    title: rubricTitle.trim(),
                    criteria: rubricCriteria
                      .split('\n')
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((text) => ({ id: uid('rc_'), text })),
                    levels: ['missing', 'partial', 'met'],
                    scoringMode: 'all-or-nothing',
                  });
                  setRubricTitle('');
                  setRubricCriteria('');
                }}
              >
                Author rubric
              </SettingsButton>
            </div>
          </div>
          <div className="border-t border-[var(--color-line)]">
            {rubrics.map((r: Rubric) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-3 border-b border-[var(--color-line)] px-4 py-2.5 text-[13px] last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="font-medium text-[var(--color-ink)]">{r.title}</span>
                  <span className="text-[var(--color-mute)]"> — {r.criteria.map((c) => c.text).join('; ')}</span>
                </span>
                <SettingsButton variant="ghost" size="xs" aria-label={`delete ${r.title}`} onClick={() => deleteRubric(r.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </SettingsButton>
              </div>
            ))}
            {!rubrics.length && (
              <div className="px-4 py-3 text-[12px] text-[var(--color-faint)]">No rubrics yet.</div>
            )}
          </div>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Backup" hint="Every problem and attempt in one file. Share a problem set without your attempts.">
        <SettingsCard>
          <div className="flex flex-wrap items-center gap-2 p-4">
            <SettingsButton
              variant="primary"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => download(exportJSON(), `proof-backup-${new Date().toISOString().slice(0, 10)}.json`)}
            >
              Export everything
            </SettingsButton>
            <SettingsButton
              onClick={() => download(exportProblemSet(problems, useWorkbench.getState().rubrics), 'proof-set.json')}
            >
              Share problem set
            </SettingsButton>
            <SettingsButton icon={<FileUp className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>
              Restore backup
            </SettingsButton>
            <SettingsButton variant="danger" onClick={() => setResetOpen(true)}>
              Reset workbench
            </SettingsButton>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = new FileReader();
                r.onload = () => {
                  const res = importJSON(String(r.result));
                  setMsg(res.ok ? 'Backup restored.' : `Restore failed: ${res.error}`);
                };
                r.readAsText(f);
                e.target.value = '';
              }}
            />
          </div>
          {msg && (
            <SettingsNote role="status" tone={msg.startsWith('Backup') || msg.startsWith('Workbench') ? 'ok' : 'bad'} className="px-4 pb-3">
              {msg}
            </SettingsNote>
          )}
        </SettingsCard>

        <SettingsConfirm
          open={resetOpen}
          onClose={() => setResetOpen(false)}
          title="Reset the workbench?"
          confirmLabel="Reset workbench"
          onConfirm={() => {
            resetWorkbench();
            setMsg('Workbench reset.');
            setResetOpen(false);
          }}
        >
          Wipes every problem, attempt, error, and session. This can't be undone.
        </SettingsConfirm>
      </SettingsSection>
    </SettingsPanel>
  );
}
