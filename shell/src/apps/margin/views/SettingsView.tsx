import React, { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { AppSettings } from '../types';
import { storageEstimate } from '../services/storageService';
import { exportBackup, importBackup } from '../services/exportService';
import { isIntegrated, setTerrainTheme, terrainIsDark } from '../../theme';
import {
  SettingsButton,
  SettingsConfirm,
  SettingsKbd,
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
  SettingsSegmented,
  SettingsSwitch,
} from '../../../settings/kit';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  onClearData: () => void;
  onNotesChanged?: () => void;
  embedded?: boolean;
}

const formatBytes = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings, onClearData, onNotesChanged, embedded = false }) => {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    storageEstimate().then(setStorage);
  }, []);

  const update = (patch: Partial<AppSettings>) => onUpdateSettings({ ...settings, ...patch });

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportStatus('Importing…');
    try {
      const counts = await importBackup(file);
      setImportStatus(
        `Imported ${counts.notes} notes, ${counts.decks} decks, ${counts.quizzes} quizzes.${
          counts.skipped ? ` Skipped ${counts.skipped} invalid record${counts.skipped === 1 ? '' : 's'}.` : ''
        }`,
      );
      onNotesChanged?.();
    } catch (err: any) {
      setImportStatus(err?.message || 'Import failed — not a valid backup file.');
    }
  };

  /* The old "Editor" prefs (font size, page width, spellcheck) tuned the
     in-app editor — margin no longer edits note content (Notes owns that),
     so the section is gone. The AppSettings fields stay for back-compat
     with stored settings blobs. */
  const shortcuts: { keys: string; action: string }[] = [
    { keys: '⌘K', action: 'Command palette' },
    { keys: '1–4', action: 'Grade a review card' },
    { keys: 'Space', action: 'Flip the current card' },
  ];

  const dark = isIntegrated() ? terrainIsDark() : settings.darkMode;

  const panel = (
    <SettingsPanel>
      <SettingsSection title="Appearance">
        <SettingsRows>
          {!embedded && (
            <SettingsRow
              title="Theme"
              hint={isIntegrated() ? 'One terrain switch — every tool follows.' : 'Light for the desk, dark for the night desk.'}
            >
              <SettingsSegmented
                label="Theme"
                value={dark ? 'dark' : 'light'}
                onChange={(v) =>
                  isIntegrated()
                    ? setTerrainTheme(v === 'dark' ? 'graphite' : 'paper')
                    : update({ darkMode: v === 'dark' })
                }
                options={[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </SettingsRow>
          )}
          <SettingsRow title="Compact density" hint="Tighter rows in the notes index.">
            <SettingsSwitch
              label="Compact density"
              checked={settings.compactMode}
              onChange={(v) => update({ compactMode: v })}
            />
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Recording">
        <SettingsRows>
          <SettingsRow title="Auto-generate titles" hint="Name recordings from their transcript.">
            <SettingsSwitch
              label="Auto-generate titles"
              checked={settings.autoGenerateTitles}
              onChange={(v) => update({ autoGenerateTitles: v })}
            />
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Data">
        <SettingsRows>
          <SettingsRow
            stacked
            title="Storage"
            hint={storage ? `${formatBytes(storage.usage)} of ${formatBytes(storage.quota)} used in this browser.` : 'Storage usage is unavailable in this browser.'}
          >
            <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--color-sheet-2)]" role="presentation">
              <div
                className="h-full rounded-full bg-[var(--color-accent)]"
                style={{ width: `${storage && storage.quota > 0 ? Math.min(100, (storage.usage / storage.quota) * 100) : 0}%` }}
              />
            </div>
          </SettingsRow>
          <SettingsRow title="Export backup" hint="Download every note, deck, and quiz as JSON.">
            <SettingsButton icon={<Download className="h-3.5 w-3.5" />} onClick={() => exportBackup()}>
              Export
            </SettingsButton>
          </SettingsRow>
          <SettingsRow stacked title="Import backup" hint="Restore from a previously exported file.">
            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton icon={<Upload className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>
                Import
              </SettingsButton>
              {importStatus && (
                <SettingsNote role="status" className="min-w-0 break-words">
                  {importStatus}
                </SettingsNote>
              )}
            </div>
          </SettingsRow>
          <SettingsRow title="Clear all materials" hint="Permanently delete every material on this device.">
            <SettingsButton variant="danger" onClick={() => setShowClearConfirm(true)}>
              Clear data
            </SettingsButton>
          </SettingsRow>
        </SettingsRows>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportFile}
        />
      </SettingsSection>

      <SettingsSection title="Shortcuts">
        <SettingsRows>
          {shortcuts.map((s) => (
            <SettingsRow key={s.keys} title={s.action}>
              <SettingsKbd>{s.keys}</SettingsKbd>
            </SettingsRow>
          ))}
        </SettingsRows>
      </SettingsSection>
    </SettingsPanel>
  );

  return (
    <>
      {embedded ? (
        panel
      ) : (
        <main className="flex-1 flex flex-col min-w-0 relative bg-paper overflow-y-auto custom-scrollbar page-lines lg:pl-[76px]">
          <header className="shrink-0 h-14 border-b border-line flex items-center px-4 md:px-6">
            <h1 className="font-serif text-xl text-ink ink-write ink-underline">Settings</h1>
          </header>
          <div className="max-w-3xl mx-auto w-full px-4 md:px-6 py-8">{panel}</div>
        </main>
      )}

      <SettingsConfirm
        open={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="Clear all materials?"
        confirmLabel="Clear everything"
        onConfirm={() => {
          onClearData();
          setShowClearConfirm(false);
        }}
      >
        Every material and transcript stored on this device will be deleted. Decks and quizzes stay.
        This can't be undone.
      </SettingsConfirm>
    </>
  );
};

export default SettingsView;
