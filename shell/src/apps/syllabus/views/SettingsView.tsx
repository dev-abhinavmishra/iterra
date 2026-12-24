import { useRef, useState } from 'react';
import { Download, Upload, Trash2 } from 'lucide-react';
import { useFolio } from '../store';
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
  SettingsSwitch,
} from '../../../settings/kit';

/**
 * Registry — the folio's own card: app base URLs for deep links, study-window
 * defaults, motion preference, and JSON backup/restore.
 */
export function SettingsView({ embedded = false }: { embedded?: boolean }) {
  const s = useFolio();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmGrades, setConfirmGrades] = useState<null | 'imported' | 'all' | 'records'>(null);
  const [gradeMsg, setGradeMsg] = useState('');

  const gradeRows = Object.values(s.commitments);
  const importedGradeCount = gradeRows.filter((c) => !!c.hacGrade).length;
  const anyGradeCount = gradeRows.filter(
    (c) => !!c.hacGrade || (typeof c.grade === 'number' && Number.isFinite(c.grade)),
  ).length;

  /* same signature as the grades ledger — bare 'done' records with no
     minutes, no weight, no completedAt are import residue, not hand work */
  const importedRows = gradeRows.filter(
    (c) =>
      c.importedFrom === 'hac' ||
      (c.type === 'assignment' &&
        c.status === 'done' &&
        c.weight === 0 &&
        c.estimatedMinutes === 0 &&
        c.loggedMinutes === 0 &&
        !c.completedAt &&
        !c.pinned &&
        (c.dependencies?.length ?? 0) === 0),
  );

  const strikeGrades = (all: boolean) => {
    const targets = Object.values(useFolio.getState().commitments).filter((c) =>
      all
        ? !!c.hacGrade || (typeof c.grade === 'number' && Number.isFinite(c.grade))
        : !!c.hacGrade,
    );
    targets.forEach((c) => s.updateCommitment(c.id, { grade: undefined, hacGrade: undefined }));
    setGradeMsg(
      `Cleared ${all ? 'all' : 'imported'} grades from ${targets.length} record${targets.length === 1 ? '' : 's'}. Courses, assignments, and schedules stay.`,
    );
    setConfirmGrades(null);
  };

  const doExport = () => {
    const blob = new Blob([s.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `syllabus-folio-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = (file: File) => {
    file.text().then((text) => {
      const res = s.importJSON(text);
      setImportMsg(
        res.ok
          ? { ok: true, text: 'Folio restored — every course, plan, and review is back on file.' }
          : { ok: false, text: res.error },
      );
    });
  };

  const remindersHint =
    !('Notification' in window)
      ? 'Unsupported in this browser.'
      : Notification.permission === 'denied'
        ? 'Blocked — allow notifications in browser settings.'
        : 'One memo on open: what’s due in 48 hours.';

  const gradesTitle =
    confirmGrades === 'records'
      ? 'Remove imported coursework?'
      : confirmGrades === 'all'
        ? 'Clear all grades?'
        : 'Clear imported grades?';

  const gradesText =
    confirmGrades === 'records'
      ? `Deletes ${importedRows.length} imported record${importedRows.length === 1 ? '' : 's'} outright — the bare assignments a grade import left behind. Hand-filed work, anything scheduled or logged, and the courses themselves stay.`
      : confirmGrades === 'all'
        ? `Strikes every score — imported and manually entered — from ${anyGradeCount} record${anyGradeCount === 1 ? '' : 's'}. Courses, assignments, and schedules stay.`
        : `Strikes scores and HAC weight details from ${importedGradeCount} imported record${importedGradeCount === 1 ? '' : 's'}. Manually entered grades stay.`;

  const panel = (
    <SettingsPanel>
      <SettingsSection title="Advanced">
        <SettingsCollapsible
          title="Connected app links"
          hint="Start launches Timer with intent, minutes, and block id. Leave defaults unless a sibling app lives somewhere else."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <SettingsField label="Timer" hint="Start launches here with intent, minutes, and block id.">
              <SettingsInput
                className="font-mono !text-[12px]"
                value={s.settings.timerBaseUrl}
                onChange={(e) => s.updateSettings({ timerBaseUrl: e.target.value })}
              />
            </SettingsField>
            <SettingsField label="Ink">
              <SettingsInput
                className="font-mono !text-[12px]"
                value={s.settings.inkBaseUrl}
                onChange={(e) => s.updateSettings({ inkBaseUrl: e.target.value })}
              />
            </SettingsField>
            <SettingsField label="Modular AI">
              <SettingsInput
                className="font-mono !text-[12px]"
                value={s.settings.modularBaseUrl}
                onChange={(e) => s.updateSettings({ modularBaseUrl: e.target.value })}
              />
            </SettingsField>
            <SettingsField label="Flashcards">
              <SettingsInput
                className="font-mono !text-[12px]"
                value={s.settings.flashcardsBaseUrl}
                onChange={(e) => s.updateSettings({ flashcardsBaseUrl: e.target.value })}
              />
            </SettingsField>
            <SettingsField label="GradeStack">
              <SettingsInput
                className="font-mono !text-[12px]"
                value={s.settings.gradestackBaseUrl}
                onChange={(e) => s.updateSettings({ gradestackBaseUrl: e.target.value })}
              />
            </SettingsField>
          </div>
        </SettingsCollapsible>
      </SettingsSection>

      <SettingsSection title="Planning defaults">
        <SettingsRows>
          <SettingsRow title="Study window" hint="First planned block starts at this time.">
            <SettingsInput
              aria-label="Study window start"
              type="time"
              className="w-32 font-mono"
              value={s.settings.studyWindowStart}
              onChange={(e) => s.updateSettings({ studyWindowStart: e.target.value })}
            />
          </SettingsRow>
          <SettingsRow title="Longest block" hint="Maximum minutes for one planned block.">
            <SettingsInput
              aria-label="Longest block minutes"
              type="number"
              min={30}
              step={15}
              className="w-24 text-center font-mono"
              value={s.settings.maxBlockMinutes}
              onChange={(e) => s.updateSettings({ maxBlockMinutes: Math.max(30, Number(e.target.value) || 90) })}
            />
          </SettingsRow>
          <SettingsRow title="Default available" hint="Minutes available to study each day.">
            <SettingsInput
              aria-label="Default available minutes"
              type="number"
              min={0}
              step={30}
              className="w-24 text-center font-mono"
              value={s.settings.defaultAvailableMinutes}
              onChange={(e) =>
                s.updateSettings({ defaultAvailableMinutes: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </SettingsRow>
          <SettingsRow title="Week starts on">
            <SettingsSelect
              aria-label="Week starts on"
              className="w-36"
              value={s.settings.weekStartsOn}
              onChange={(e) => s.updateSettings({ weekStartsOn: Number(e.target.value) === 0 ? 0 : 1 })}
            >
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </SettingsSelect>
          </SettingsRow>
          <SettingsRow title="Motion" hint="Full forces motion; reduced honors calm.">
            <SettingsSelect
              aria-label="Motion"
              className="w-36"
              value={s.settings.motion}
              onChange={(e) => s.updateSettings({ motion: e.target.value === 'reduced' ? 'reduced' : 'full' })}
            >
              <option value="full">Full</option>
              <option value="reduced">Reduced</option>
            </SettingsSelect>
          </SettingsRow>
          <SettingsRow title="Desk reminders" hint={remindersHint}>
            <SettingsSwitch
              label="Desk reminders"
              checked={!!s.settings.remindersEnabled}
              onChange={async (next) => {
                if (!('Notification' in window)) return;
                if (next) {
                  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
                  s.updateSettings({ remindersEnabled: p === 'granted' });
                } else {
                  s.updateSettings({ remindersEnabled: false });
                }
              }}
            />
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection
        title="Backup"
        hint="Everything lives in this browser — no sign-in, no server. The export restores courses, commitments, blocks, links, and reviews into any other folio."
      >
        <SettingsRows>
          <SettingsActions>
            <SettingsButton variant="primary" icon={<Download className="h-3.5 w-3.5" />} onClick={doExport}>
              Export folio
            </SettingsButton>
            <SettingsButton
              icon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => fileRef.current?.click()}
            >
              Restore folio
            </SettingsButton>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) doImport(f);
                e.target.value = '';
              }}
            />
          </SettingsActions>
        </SettingsRows>
        {importMsg && (
          <SettingsNote role="status" tone={importMsg.ok ? 'ok' : 'bad'} className="mt-2">
            {importMsg.text}
          </SettingsNote>
        )}
      </SettingsSection>

      <SettingsSection title="Start over" hint="These actions delete data. Export a backup first.">
        <SettingsRows>
          <SettingsRow title="Reset the folio" hint="Deletes every course, commitment, block, and review.">
            <SettingsButton
              variant="danger"
              icon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => setConfirmReset(true)}
            >
              Reset folio…
            </SettingsButton>
          </SettingsRow>
          <SettingsRow
            stacked
            title="Grades"
            hint="Clear scores, or remove bare assignments a grade import left behind. Records stay filed."
          >
            <div className="flex flex-wrap items-center gap-2">
              {importedGradeCount > 0 && (
                <SettingsButton
                  variant="danger"
                  onClick={() => {
                    setGradeMsg('');
                    setConfirmGrades('imported');
                  }}
                >
                  Clear imported grades ({importedGradeCount})
                </SettingsButton>
              )}
              {anyGradeCount > importedGradeCount && (
                <SettingsButton
                  variant="danger"
                  onClick={() => {
                    setGradeMsg('');
                    setConfirmGrades('all');
                  }}
                >
                  Clear all grades ({anyGradeCount})
                </SettingsButton>
              )}
              {importedRows.length > 0 && (
                <SettingsButton
                  variant="danger"
                  onClick={() => {
                    setGradeMsg('');
                    setConfirmGrades('records');
                  }}
                >
                  Remove imported coursework ({importedRows.length})
                </SettingsButton>
              )}
              {anyGradeCount === 0 && importedRows.length === 0 && (
                <span className="text-[12px] text-[var(--color-faint)]">No scores on file.</span>
              )}
            </div>
            {gradeMsg && (
              <SettingsNote role="status" className="mt-2">
                {gradeMsg}
              </SettingsNote>
            )}
          </SettingsRow>
        </SettingsRows>

        <SettingsConfirm
          open={confirmReset}
          onClose={() => setConfirmReset(false)}
          title="Reset the folio?"
          cancelLabel="Keep it"
          confirmLabel="Reset folio"
          onConfirm={() => {
            s.resetFolio();
            setConfirmReset(false);
          }}
        >
          Deletes every course, commitment, study block, and review. Export first if the record matters.
        </SettingsConfirm>

        <SettingsConfirm
          open={!!confirmGrades}
          onClose={() => setConfirmGrades(null)}
          title={gradesTitle}
          cancelLabel="Keep it"
          confirmLabel={confirmGrades === 'records' ? 'Remove records' : 'Clear grades'}
          onConfirm={() => {
            if (confirmGrades === 'records') {
              const ids = importedRows.map((c) => c.id);
              s.removeCommitments(ids);
              setGradeMsg(
                `Removed ${ids.length} imported record${ids.length === 1 ? '' : 's'}. Courses stay — archive empty ones in Semester.`,
              );
              setConfirmGrades(null);
            } else {
              strikeGrades(confirmGrades === 'all');
            }
          }}
        >
          {gradesText}
        </SettingsConfirm>
      </SettingsSection>
    </SettingsPanel>
  );

  if (embedded) return panel;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="kicker mb-1">REGISTRY</div>
          <h1 className="slab text-[28px] font-semibold leading-none">The folio’s own card</h1>
        </div>
      </div>
      {panel}
    </div>
  );
}
