// ── Settings — the registrar's back office ───────────────────────────────────
// Register preferences, courses, suite base URLs, and the export/restore desk.
// Everything lives on this device; export is the whole register, one document.

import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useRegister } from '../store';
import { Sheet } from '../components/Sheet';
import { RoutineForm } from '../components/RoutineForm';
import {
  SettingsActions,
  SettingsButton,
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
} from '../../../settings/kit';

export function SettingsView({ embedded = false }: { embedded?: boolean }) {
  const s = useRegister();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [routineOpen, setRoutineOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const download = () => {
    const blob = new Blob([s.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rhythm-register-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('The machine was exported as one JSON document.');
  };

  const panel = (
    <SettingsPanel>
      <SettingsSection
        title="Routines"
        hint="The channels patched into your week."
        action={
          <SettingsButton icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setRoutineOpen(true)}>
            Add routine
          </SettingsButton>
        }
      >
        <SettingsRows>
          {Object.values(s.routines).length === 0 && (
            <div className="px-4 py-3 text-[12px] text-[var(--color-faint)]">None yet — add your first routine.</div>
          )}
          {Object.values(s.routines).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
              <span className="flex min-w-0 items-center gap-2 text-[var(--color-ink)]">
                <i
                  aria-hidden="true"
                  className="inline-block h-3 w-3 shrink-0 rounded-full"
                  style={{ background: `var(--color-acc-${r.accent})` }}
                />
                <span className="truncate">{r.name}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] uppercase text-[var(--color-faint)]">
                {r.status === 'active' ? `${r.target.perWeek}×/wk` : r.status}
              </span>
            </div>
          ))}
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Preferences">
        <SettingsRows>
          <SettingsRow title="Week starts on">
            <SettingsSelect
              aria-label="Week starts on"
              className="w-36"
              value={s.settings.weekStartsOn}
              onChange={(e) => s.updateSettings({ weekStartsOn: Number(e.target.value) as 0 | 1 })}
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </SettingsSelect>
          </SettingsRow>
          <SettingsRow title="Motion" hint="System follows your device preference.">
            <SettingsSelect
              aria-label="Motion"
              className="w-36"
              value={s.settings.motion}
              onChange={(e) => s.updateSettings({ motion: e.target.value as 'system' | 'full' | 'reduced' })}
            >
              <option value="system">System</option>
              <option value="full">Full</option>
              <option value="reduced">Reduced</option>
            </SettingsSelect>
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Courses" hint="Context for routines and filters.">
        <SettingsRows>
          {Object.values(s.courses).length === 0 && (
            <div className="px-4 py-3 text-[12px] text-[var(--color-faint)]">No courses yet.</div>
          )}
          {Object.values(s.courses).map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
              <span className="min-w-0 truncate text-[var(--color-ink)]">
                {c.name}
                {c.code && (
                  <span className="ml-1 font-mono text-[10px] uppercase text-[var(--color-faint)]">{c.code}</span>
                )}
              </span>
              <SettingsButton variant="ghost" size="xs" onClick={() => s.removeCourse(c.id)}>
                Remove
              </SettingsButton>
            </div>
          ))}
          <form
            className="flex flex-wrap items-end gap-2 px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!courseName.trim()) return;
              s.addCourse({ name: courseName, code: courseCode || undefined });
              setCourseName('');
              setCourseCode('');
            }}
          >
            <SettingsField label="Course name" className="min-w-[10rem] flex-1">
              <SettingsInput
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Course name"
              />
            </SettingsField>
            <SettingsField label="Code" className="w-28">
              <SettingsInput
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="HIST 140"
              />
            </SettingsField>
            <SettingsButton type="submit" variant="primary" disabled={!courseName.trim()}>
              Add course
            </SettingsButton>
          </form>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Advanced">
        <SettingsCollapsible
          title="Connected app links"
          hint="Used for evidence links and connection hints. Leave defaults unless a sibling app lives somewhere else."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['timerBaseUrl', 'Timer'],
                ['flashcardsBaseUrl', 'Flashcards'],
                ['inkBaseUrl', 'Ink'],
                ['syllabusBaseUrl', 'Syllabus'],
                ['proofBaseUrl', 'Proof'],
                ['gradestackBaseUrl', 'GradeStack'],
                ['modularBaseUrl', 'Modular AI'],
              ] as const
            ).map(([key, label]) => (
              <SettingsField key={key} label={label}>
                <SettingsInput
                  className="font-mono !text-[11.5px]"
                  value={s.settings[key]}
                  onChange={(e) => s.updateSettings({ [key]: e.target.value })}
                />
              </SettingsField>
            ))}
          </div>
        </SettingsCollapsible>
      </SettingsSection>

      <SettingsSection
        title="Backup & restore"
        hint="Local-first means you hold the file. Export carries every routine, check-in, event, mapping, exception, friction note, review, experiment, and setting."
      >
        <SettingsRows>
          <SettingsActions>
            <SettingsButton variant="primary" onClick={download}>
              Export JSON
            </SettingsButton>
            <SettingsButton onClick={() => fileRef.current?.click()}>Restore…</SettingsButton>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const res = s.importJSON(await f.text());
                setMsg(res.ok ? 'Machine restored from backup.' : `Restore failed: ${res.error}`);
                e.target.value = '';
              }}
            />
          </SettingsActions>
        </SettingsRows>
        {msg && (
          <SettingsNote role="status" tone={msg.startsWith('Restore failed') ? 'bad' : 'ok'} className="mt-2">
            {msg}
          </SettingsNote>
        )}
      </SettingsSection>

      <SettingsSection
        title="Start over"
        hint="Cuts every routine, check-in, and review. Export first — there is no undo for a wiped machine."
      >
        <SettingsRows>
          <SettingsRow title="Factory reset" hint="Deletes all Rhythm data stored in this browser.">
            <SettingsButton variant="danger" onClick={() => setResetConfirm(true)}>
              Factory reset…
            </SettingsButton>
          </SettingsRow>
        </SettingsRows>

        <SettingsConfirm
          open={resetConfirm}
          onClose={() => setResetConfirm(false)}
          title="Factory reset Rhythm?"
          cancelLabel="Keep it"
          confirmLabel="Reset everything"
          onConfirm={() => {
            s.resetRegister();
            setResetConfirm(false);
          }}
        >
          Cuts every routine, check-in, review, and experiment stored in this browser. This can't be undone.
        </SettingsConfirm>
      </SettingsSection>

      {routineOpen && (
        <Sheet title="Patch a channel" onClose={() => setRoutineOpen(false)} wide>
          <RoutineForm onDone={() => setRoutineOpen(false)} autofocusName />
        </Sheet>
      )}
    </SettingsPanel>
  );

  if (embedded) return panel;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <div className="kicker mb-1">Service bay</div>
        <h1 className="disp text-2xl">Machine setup</h1>
      </div>
      {panel}
    </div>
  );
}
