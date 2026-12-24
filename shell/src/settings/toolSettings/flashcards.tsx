import {
  SettingsKbd,
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
} from '../kit';

const SHORTCUTS: Array<[string, string]> = [
  ['Space', 'flip card'],
  ['← →', 'next / previous'],
  ['S', 'shuffle deck'],
  ['B', 'star card'],
  ['R', 'swap card sides'],
  ['F', 'fullscreen card'],
  ['*', 'starred-only filter'],
  ['K / L', 'learn: knew it / again'],
  ['1–4', 'quiz: answer 1–4'],
  ['?', 'this keyboard map'],
  ['Esc', 'close dialog'],
];

export default function FlashcardsToolSettings() {
  return (
    <SettingsPanel>
      <SettingsSection
        title="Keyboard map"
        hint="Works from anywhere in Flashcards except inside a text field."
      >
        <SettingsRows>
          {SHORTCUTS.map(([key, action]) => (
            <SettingsRow key={key} title={action}>
              <SettingsKbd>{key}</SettingsKbd>
            </SettingsRow>
          ))}
        </SettingsRows>
        <SettingsNote className="mt-2">Theme and motion follow the workspace Appearance settings.</SettingsNote>
      </SettingsSection>
    </SettingsPanel>
  );
}
