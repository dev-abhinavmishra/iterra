import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Upload, BookText } from 'lucide-react';
import { useStore, type Prefs } from '../store';
import { downloadFile, libraryToMarkdown } from '../lib/notes';
import {
  SettingsButton,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
  SettingsSegmented,
  SettingsSwitch,
} from '../../../settings/kit';

const textSizes: { id: Prefs['editorTextSize']; label: string; sampleClass: string }[] = [
  { id: 'sm', label: 'Small', sampleClass: 'text-[13px]' },
  { id: 'md', label: 'Medium', sampleClass: 'text-[16px]' },
  { id: 'lg', label: 'Large', sampleClass: 'text-[19px]' },
];

export const InkSettings: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { prefs, setPrefs, notes, importNotes, setNotice } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);

  const exportAll = () => {
    const live = notes.filter(n => !n.trashedAt);
    downloadFile('ink-library.json', JSON.stringify(live, null, 2), 'application/json');
  };

  const bindLibrary = () => {
    const live = notes.filter(n => !n.trashedAt);
    downloadFile('ink-library.md', libraryToMarkdown(live));
  };

  const onImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const count = importNotes(parsed);
      setNotice({ message: count ? `Imported ${count} note${count === 1 ? '' : 's'}` : 'Nothing to import in that file' });
      onClose();
    } catch {
      setNotice({ message: 'That file is not valid JSON' });
      onClose();
    }
  };

  return (
    <SettingsPanel>
      <SettingsSection title="Writing">
        <SettingsRows>
          <SettingsRow title="Writing size" hint="Text size in the editor.">
            <SettingsSegmented
              label="Writing size"
              value={prefs.editorTextSize}
              options={textSizes.map((size) => ({
                value: size.id,
                label: (
                  <span className="inline-flex items-baseline gap-1.5">
                    <span aria-hidden="true" className={`font-serif leading-none ${size.sampleClass}`}>Aa</span>
                    {size.label}
                  </span>
                ),
              }))}
              onChange={(value) => setPrefs({ editorTextSize: value })}
            />
          </SettingsRow>
          <SettingsRow title="Wet ink" hint="Words land wet on the page and dry as you write.">
            <SettingsSwitch
              label="Wet ink"
              checked={prefs.wetInk}
              onChange={() => setPrefs({ wetInk: !prefs.wetInk })}
            />
          </SettingsRow>
          <SettingsRow title="Typewriter mode" hint="Dim everything but the current paragraph in Deep work.">
            <SettingsSwitch
              label="Typewriter mode"
              checked={prefs.typewriter}
              onChange={() => setPrefs({ typewriter: !prefs.typewriter })}
            />
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Library">
        <SettingsRows>
          <SettingsRow
            stacked
            title="Backup and export"
            hint="Ink is local-first. Notes live in this browser's storage — export for backup, or bind every page into one Markdown file."
          >
            <div className="flex flex-wrap items-center gap-2">
              <SettingsButton icon={<Download className="h-3.5 w-3.5" />} onClick={exportAll}>
                Export
              </SettingsButton>
              <SettingsButton icon={<Upload className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>
                Import
              </SettingsButton>
              <SettingsButton
                icon={<BookText className="h-3.5 w-3.5" />}
                onClick={bindLibrary}
                title="Every page as one Markdown volume"
              >
                Bind
              </SettingsButton>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImportFile} />
            </div>
          </SettingsRow>
        </SettingsRows>
      </SettingsSection>
    </SettingsPanel>
  );
};

export const SettingsPopover: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[80]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-full left-2 right-2 mb-2 z-[81] max-h-[min(70vh,34rem)] overflow-y-auto bg-paper border border-line rounded-md shadow-pop"
          >
            <div className="sticky top-0 z-10 border-b border-[var(--color-line)] bg-[var(--color-sheet)] px-4 py-3">
              <p className="text-[13px] font-semibold text-[var(--color-ink)]">Desk settings</p>
            </div>
            <div className="px-3 py-3">
              <InkSettings onClose={onClose} />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
