import { useSyncExternalStore } from 'react';
import { board } from '../../apps/boxed/store';

const label = (hour: number) => `${hour % 12 || 12}:00 ${hour % 24 < 12 ? 'AM' : 'PM'}`;

export default function BoxedToolSettings() {
  const { dayStart, dayEnd } = useSyncExternalStore(board.subscribe, board.getState);
  return (
    <div className="mx-auto max-w-2xl px-5 py-7 sm:px-7">
      <h2 className="text-base font-semibold text-[var(--color-ink)]">Timeline hours</h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--color-mute)]">Choose the hours shown on your Daily Board. You can also change these on the board.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[13px] font-medium text-[var(--color-ink)]">Start of day
          <select className="rounded-md border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2" value={dayStart} onChange={e => board.setDayRange('dayStart', Number(e.target.value))}>
            {Array.from({ length: dayEnd }, (_, hour) => <option key={hour} value={hour}>{label(hour)}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-[13px] font-medium text-[var(--color-ink)]">End of day
          <select className="rounded-md border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2" value={dayEnd} onChange={e => board.setDayRange('dayEnd', Number(e.target.value))}>
            {Array.from({ length: 24 - dayStart }, (_, index) => dayStart + index + 1).map(hour => <option key={hour} value={hour}>{label(hour)}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-[var(--color-mute)]">Changing the visible hours doesn’t delete your scheduled blocks.</p>
    </div>
  );
}
