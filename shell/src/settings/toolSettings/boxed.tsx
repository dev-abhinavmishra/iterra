import { useSyncExternalStore } from 'react';
import { board } from '../../apps/boxed/store';
import {
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
  SettingsSelect,
} from '../kit';

const label = (hour: number) => `${hour % 12 || 12}:00 ${hour % 24 < 12 ? 'AM' : 'PM'}`;

export default function BoxedToolSettings() {
  const { dayStart, dayEnd } = useSyncExternalStore(board.subscribe, board.getState);
  return (
    <SettingsPanel>
      <SettingsSection
        title="Timeline hours"
        hint="Choose the hours shown on your Daily Board. You can also change these on the board."
      >
        <SettingsRows>
          <SettingsRow title="Start of day" hint="First hour on the board.">
            <SettingsSelect
              aria-label="Start of day"
              className="w-40"
              value={dayStart}
              onChange={(e) => board.setDayRange('dayStart', Number(e.target.value))}
            >
              {Array.from({ length: dayEnd }, (_, hour) => (
                <option key={hour} value={hour}>{label(hour)}</option>
              ))}
            </SettingsSelect>
          </SettingsRow>
          <SettingsRow title="End of day" hint="The board ends at this hour.">
            <SettingsSelect
              aria-label="End of day"
              className="w-40"
              value={dayEnd}
              onChange={(e) => board.setDayRange('dayEnd', Number(e.target.value))}
            >
              {Array.from({ length: 24 - dayStart }, (_, index) => dayStart + index + 1).map((hour) => (
                <option key={hour} value={hour}>{label(hour)}</option>
              ))}
            </SettingsSelect>
          </SettingsRow>
        </SettingsRows>
        <SettingsNote className="mt-2">Changing the visible hours doesn’t delete your scheduled blocks.</SettingsNote>
      </SettingsSection>
    </SettingsPanel>
  );
}
