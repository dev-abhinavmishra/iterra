import { useState, useRef, useEffect } from 'react';
import { AlertCircle, Download, LogIn, Upload } from 'lucide-react';
import { useStore } from '../store';
import { GradingScale, downloadFile, DEFAULT_SCALE } from '../lib/grading';
import { firebaseEnabled, signInWithGoogle, logOut, describeAuthError } from '../lib/firebase';
import { feed } from '../lib/iterra';
import { readByok } from '../../../ai';
import { isIntegrated, onTerrainTheme, setTerrainTheme, terrainIsDark } from '../../theme';
import { PageHeader } from '../components/ui';
import {
  SettingsActions,
  SettingsButton,
  SettingsCard,
  SettingsConfirm,
  SettingsInput,
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
  SettingsSegmented,
  SettingsSwitch,
} from '../../../settings/kit';

const SCALE_ROWS: Array<{ letter: keyof GradingScale; hint: string }> = [
  { letter: 'A', hint: 'excellent' },
  { letter: 'B', hint: 'good' },
  { letter: 'C', hint: 'satisfactory' },
  { letter: 'D', hint: 'passing' },
];

export function Settings({ embedded = false }: { embedded?: boolean }) {
  const theme = useStore(s => s.theme);
  const setTheme = useStore(s => s.setTheme);
  const gradingScale = useStore(s => s.gradingScale);
  const setGradingScale = useStore(s => s.setGradingScale);
  const partialCredit = useStore(s => s.partialCredit);
  const setPartialCredit = useStore(s => s.setPartialCredit);
  const geminiKey = useStore(s => s.geminiKey);
  const setGeminiKey = useStore(s => s.setGeminiKey);
  const iterraAiKey = readByok();
  const regradeAll = useStore(s => s.regradeAll);
  const exportData = useStore(s => s.exportData);
  const importData = useStore(s => s.importData);
  const clearAllData = useStore(s => s.clearAllData);
  const tests = useStore(s => s.tests);
  const scans = useStore(s => s.scans);
  const user = useStore(s => s.user);

  /* persisted scale could be corrupt/missing bands — seed the draft from
     defaults so the editor never starts on undefined cutoffs */
  const [scaleDraft, setScaleDraft] = useState<GradingScale>({ ...DEFAULT_SCALE, ...(gradingScale ?? {}) });
  const [scaleDirty, setScaleDirty] = useState(false);
  const [keyDraft, setKeyDraft] = useState(geminiKey);
  const [keyDirty, setKeyDirty] = useState(false);
  const [regrading, setRegrading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const saveScale = async () => {
    const ordered = [...SCALE_ROWS].map(r => scaleDraft[r.letter]);
    const valid = ordered.every((v, i) => typeof v === 'number' && !isNaN(v) && v >= 0 && v <= 100 && (i === 0 || v <= ordered[i - 1]));
    if (!valid) {
      flash('Cutoffs must descend A ≥ B ≥ C ≥ D, between 0 and 100.');
      return;
    }
    setGradingScale({ ...scaleDraft });
    setScaleDirty(false);
    setRegrading(true);
    await regradeAll();
    setRegrading(false);
    flash('Scale saved — every stored attempt re-graded.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const n = importData(text);
      flash(n === 0
        ? 'Nothing new in that file — every record is already on the desk.'
        : `Imported ${n} new item${n === 1 ? '' : 's'}.`);
    } catch {
      flash("That file isn't a GradeStack backup.");
    }
  };

  const handleSignIn = async () => {
    setSignInError(null);
    try {
      await signInWithGoogle();
    } catch (e) {
      setSignInError(describeAuthError(e));
    }
  };

  const handleReset = async () => {
    await clearAllData();
    setConfirmReset(false);
    flash('Everything cleared.');
  };

  /* integrated: appearance is the terrain's single switch — the segmented
     control flips it for every tool instead of a gradestack-local pref */
  const integrated = isIntegrated();
  const [terrainDark, setTerrainDark] = useState(terrainIsDark());
  useEffect(() => onTerrainTheme(t => setTerrainDark(t === 'graphite')), []);
  const themes: Array<{ id: 'light' | 'dark' | 'system'; label: string }> = integrated
    ? [
      { id: 'light', label: 'Paper' },
      { id: 'dark', label: 'Ink' },
    ]
    : [
      { id: 'light', label: 'Paper' },
      { id: 'dark', label: 'Ink' },
      { id: 'system', label: 'System' },
    ];
  const themeValue: 'light' | 'dark' | 'system' = integrated ? (terrainDark ? 'dark' : 'light') : theme;
  const themePick = (id: 'light' | 'dark' | 'system') =>
    integrated ? setTerrainTheme(id === 'dark' ? 'graphite' : 'paper') : setTheme(id);

  return (
    <div className={embedded ? '' : 'p-6 lg:p-10 max-w-3xl mx-auto w-full flex-1'}>
      {!embedded && <PageHeader title="Settings" description="Grading rules, reader key, and your data." />}

      <SettingsPanel>
        {notice && (
          <p role="status" className="rounded-[6px] border border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)] px-4 py-2.5 text-[12.5px] font-medium text-[var(--color-ink)]">
            {notice}
          </p>
        )}

        {!embedded && (
          <SettingsSection title="Appearance">
            <SettingsRows>
              <SettingsRow
                title="Theme"
                hint={integrated ? 'One terrain switch — every tool follows.' : 'Light for the desk, dark for the night desk.'}
              >
                <SettingsSegmented
                  label="Theme"
                  value={themeValue}
                  options={themes.map(t => ({ value: t.id, label: t.label }))}
                  onChange={themePick}
                />
              </SettingsRow>
            </SettingsRows>
          </SettingsSection>
        )}

        {/* Grading scale */}
        <SettingsSection
          title="Grading scale"
          hint="Minimum percentage for each letter. Below D is an F."
          action={
            <SettingsButton
              variant="ghost"
              size="xs"
              onClick={() => {
                setScaleDraft({ ...DEFAULT_SCALE });
                setScaleDirty(true);
              }}
            >
              Reset to 90/80/70/60
            </SettingsButton>
          }
        >
          <SettingsRows>
            {SCALE_ROWS.map(({ letter, hint }) => (
              <SettingsRow
                key={letter}
                title={`${letter} — ${hint}`}
                hint={letter === 'D' ? 'Minimum passing grade.' : 'And above.'}
              >
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-[12px] text-[var(--color-faint)]">≥</span>
                  <SettingsInput
                    type="number"
                    min={0}
                    max={100}
                    aria-label={`Minimum percent for ${letter}`}
                    value={scaleDraft[letter]}
                    onChange={(e) => {
                      setScaleDraft(d => ({ ...d, [letter]: parseFloat(e.target.value) }));
                      setScaleDirty(true);
                    }}
                    className="w-24 text-center font-mono font-semibold"
                  />
                  <span aria-hidden="true" className="w-4 text-[12px] text-[var(--color-faint)]">%</span>
                </div>
              </SettingsRow>
            ))}
            <SettingsRow
              title="Partial credit on multi-mark questions"
              hint="A 'mark all that apply' answer scores the fraction of correct options chosen. Toggling re-grades stored attempts."
            >
              <SettingsSwitch
                label="Partial credit on multi-mark questions"
                checked={partialCredit}
                onChange={async (v) => {
                  setPartialCredit(v);
                  setRegrading(true);
                  await regradeAll();
                  setRegrading(false);
                  flash(v ? 'Partial credit on — every stored attempt re-graded.' : 'Partial credit off — every stored attempt re-graded.');
                }}
              />
            </SettingsRow>
            <SettingsActions align="end">
              <SettingsButton
                disabled={regrading || scans.length === 0}
                onClick={async () => {
                  setRegrading(true);
                  await regradeAll();
                  setRegrading(false);
                  flash('Every stored attempt re-graded with the current rules.');
                }}
              >
                Re-grade all attempts
              </SettingsButton>
              <SettingsButton
                variant="primary"
                onClick={() => void saveScale()}
                disabled={!scaleDirty || regrading}
              >
                {regrading ? 'Re-grading…' : 'Save scale + re-grade all'}
              </SettingsButton>
            </SettingsActions>
          </SettingsRows>
        </SettingsSection>

        {/* Sheet reader */}
        <SettingsSection
          id="gradestack-sheet-reader-title"
          title="Sheet reader"
          hint="Photos and scanned pages are read with AI from Iterra’s shared pool. Your own key is tried first. Filled GradeStack PDFs grade locally — no key needed."
        >
          <SettingsCard className="p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="gradestack-reader-key" className="sr-only">Gemini API key</label>
              <SettingsInput
                id="gradestack-reader-key"
                type="password"
                value={keyDraft}
                onChange={(e) => {
                  setKeyDraft(e.target.value);
                  setKeyDirty(true);
                }}
                placeholder="Gemini API key (optional)"
                aria-describedby="gradestack-reader-key-hint"
                className="font-mono sm:flex-1"
                autoComplete="off"
              />
              <SettingsButton
                className="shrink-0 px-5 max-sm:w-full"
                disabled={!keyDirty}
                onClick={() => {
                  setGeminiKey(keyDraft.trim());
                  setKeyDirty(false);
                  flash(keyDraft.trim() ? 'Reader key saved.' : 'Reader key cleared.');
                }}
              >
                Save
              </SettingsButton>
            </div>
            <p id="gradestack-reader-key-hint" className="mt-2 text-[12px] leading-relaxed text-[var(--color-mute)]">
              {geminiKey
                ? 'A Gemini key is saved in this browser for GradeStack.'
                : iterraAiKey
                  ? 'No GradeStack-only key — your Iterra AI key from Settings → Iterra AI is tried first.'
                  : 'No key saved — the shared pool is used. Add one only if you hit rate limits.'}
              {' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap font-medium text-[var(--color-accent)] underline underline-offset-2"
              >
                Get a Gemini key ↗
              </a>
            </p>
          </SettingsCard>
        </SettingsSection>

        {/* Data */}
        <SettingsSection
          title="Your data"
          hint={`${tests.length} practice sheet${tests.length === 1 ? '' : 's'} · ${scans.length} attempt${scans.length === 1 ? '' : 's'} on this desk.`}
        >
          <SettingsRows>
            <SettingsActions>
              <SettingsButton
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => {
                  downloadFile(`gradestack-backup-${new Date().toISOString().slice(0, 10)}.json`, exportData(), 'application/json');
                  feed('backup exported', '/apps/gradestack/');
                }}
              >
                Export backup (JSON)
              </SettingsButton>
              <SettingsButton icon={<Upload className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>
                Restore backup
              </SettingsButton>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void handleImport(e)} />
            </SettingsActions>
          </SettingsRows>
          <SettingsNote className="mt-2">
            Backups include settings and all saved data — sheet photos are left out to keep files small.
          </SettingsNote>
        </SettingsSection>

        {/* Sync */}
        <SettingsSection title="Cloud sync" hint="Keep your practice sheets and attempts in sync across devices.">
          <SettingsRows>
            {firebaseEnabled ? (
              user ? (
                <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt=""
                        className="h-9 w-9 rounded-full border border-[var(--color-line)]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent-soft)] font-mono text-xs font-semibold text-[var(--color-accent)]">
                        {(user.email || '?')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[var(--color-ink)]">{user.displayName || user.email}</p>
                      <p className="text-[12px] text-[var(--color-mute)]">Syncing to this account.</p>
                    </div>
                  </div>
                  <SettingsButton onClick={() => void logOut()}>Sign out</SettingsButton>
                </div>
              ) : (
                <div className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                    <p className="min-w-0 flex-1 basis-48 text-[13px] text-[var(--color-mute)]">
                      Sign in to keep your practice sheets and attempts in sync across devices.
                    </p>
                    <SettingsButton
                      icon={<LogIn className="h-3.5 w-3.5" />}
                      onClick={() => void handleSignIn()}
                    >
                      Sign in with Google
                    </SettingsButton>
                  </div>
                  {signInError && (
                    <p role="alert" className="mt-2.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-[var(--color-bad)]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{signInError}</span>
                    </p>
                  )}
                </div>
              )
            ) : (
              <div className="px-4 py-3 text-[13px] leading-snug text-[var(--color-mute)]">
                No Firebase project is configured, so everything stays in this browser's storage. Backups above still work.
              </div>
            )}
          </SettingsRows>
        </SettingsSection>

        {/* Danger */}
        <SettingsSection
          title="Factory reset"
          hint="Wipes every assessment, every attempt, and all settings — local and (if signed in) synced."
        >
          <SettingsRows>
            <SettingsRow title="Clear all data" hint="This can't be undone.">
              <SettingsButton variant="danger" onClick={() => setConfirmReset(true)}>
                Clear all data…
              </SettingsButton>
            </SettingsRow>
          </SettingsRows>
          <SettingsConfirm
            open={confirmReset}
            onClose={() => setConfirmReset(false)}
            title="Factory reset GradeStack?"
            confirmLabel="Yes, wipe everything"
            onConfirm={handleReset}
          >
            Wipes every assessment, every attempt, and all settings — local and (if signed in) synced.
            This can't be undone.
          </SettingsConfirm>
        </SettingsSection>
      </SettingsPanel>
    </div>
  );
}
