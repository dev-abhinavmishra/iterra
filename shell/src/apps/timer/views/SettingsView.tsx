import { useState } from 'react';
import { clearSessions } from '../lib/stats';
import { ACCENTS, useSettings, updateSettings } from '../lib/settings';
import { isIntegrated, terrainIsDark, toggleTerrainTheme } from '../../theme';
import { stationChime, flapTick } from '../lib/sound';
import { vibrate } from '../lib/utils';
import {
  SettingsButton,
  SettingsConfirm,
  SettingsKbd,
  SettingsNote,
  SettingsPanel,
  SettingsRow,
  SettingsRows,
  SettingsSection,
  SettingsSwitch,
} from '../../../settings/kit';

export default function SettingsView({ embedded = false }: { active?: boolean; embedded?: boolean }) {
  const settings = useSettings();
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState(false);

  const clearAll = () => {
    clearSessions();
    vibrate([50, 50, 50]);
    setConfirm(false);
    setToast(true);
    window.setTimeout(() => setToast(false), 2800);
  };

  const rows = [
    {
      title: 'Board sounds',
      hint: 'Relay clicks, flap lands, and the finishing chime.',
      on: settings.sound,
      toggle: () => {
        vibrate(15);
        updateSettings({ sound: !settings.sound });
        if (!settings.sound) window.setTimeout(stationChime, 120);
      },
    },
    {
      title: 'Second ticks',
      hint: 'A tick each second while a countdown or interval runs.',
      on: settings.ticks,
      toggle: () => {
        vibrate(15);
        updateSettings({ ticks: !settings.ticks });
      },
    },
    {
      title: 'Full motion',
      hint: 'Flap flips, cascades and ambient motion. Overrides your system’s reduce-motion setting.',
      on: settings.motion === 'full',
      toggle: () => {
        vibrate(15);
        updateSettings({ motion: settings.motion === 'full' ? 'reduced' : 'full' });
      },
    },
    ...(!embedded
      ? [
          {
            title: 'Night board',
            hint: isIntegrated()
              ? 'Graphite wall and dim ink — one terrain switch, every tool follows.'
              : 'Graphite wall and dim ink for low light. Turn it off to keep the plaster room.',
            on: isIntegrated() ? terrainIsDark() : settings.theme === 'night',
            toggle: () => {
              vibrate(15);
              if (isIntegrated()) toggleTerrainTheme();
              else updateSettings({ theme: settings.theme === 'night' ? 'day' : 'night' });
            },
          },
        ]
      : []),
  ];

  const panel = (
    <SettingsPanel>
      {!embedded && !isIntegrated() && (
        <SettingsSection title="Signal colour" hint="Accent colour for the timer board.">
          <SettingsRows>
            <SettingsRow stacked title="Accent" hint="Pick the colour of the signal lamps.">
              <div className="flex flex-wrap gap-2">
                {ACCENTS.map((t) => {
                  const on = settings.accent === t.name;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        vibrate(20);
                        flapTick();
                        updateSettings({ accent: t.name });
                      }}
                      className={`inline-flex items-center gap-2 rounded-[5px] border px-2.5 py-1.5 text-[12px] font-medium cursor-pointer ${
                        on
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-ink)]'
                          : 'border-[var(--color-line)] text-[var(--color-mute)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ backgroundColor: t.signal }} />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </SettingsRow>
          </SettingsRows>
        </SettingsSection>
      )}

      <SettingsSection title="Behaviour">
        <SettingsRows>
          {rows.map((row) => (
            <SettingsRow key={row.title} title={row.title} hint={row.hint}>
              <SettingsSwitch label={row.title} checked={row.on} onChange={row.toggle} />
            </SettingsRow>
          ))}
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Keys">
        <SettingsRows>
          {[
            ['Space', 'run / pause'],
            ['R', 'reset'],
            ['L', 'lap'],
            ['F', 'focus mode'],
            ['Esc', 'exit / close'],
          ].map(([key, action]) => (
            <SettingsRow key={key} title={action}>
              <SettingsKbd>{key}</SettingsKbd>
            </SettingsRow>
          ))}
        </SettingsRows>
      </SettingsSection>

      <SettingsSection title="Data">
        <SettingsRows>
          <SettingsRow title="Clear session log" hint="Deletes every recorded session, streak and stat.">
            <SettingsButton
              variant="danger"
              onClick={() => {
                vibrate(20);
                setConfirm(true);
              }}
            >
              Clear log
            </SettingsButton>
          </SettingsRow>
        </SettingsRows>
        {toast && (
          <SettingsNote tone="ok" role="status" className="mt-2">
            Session log cleared
          </SettingsNote>
        )}
      </SettingsSection>

      <SettingsConfirm
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Clear the log?"
        cancelLabel="Keep it"
        confirmLabel="Wipe"
        onConfirm={clearAll}
      >
        This can't be undone. Session history, streaks and stats are wiped from this device.
      </SettingsConfirm>
    </SettingsPanel>
  );

  if (embedded) return panel;

  return (
    <div className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 py-6">
      <div className="mb-8">
        <div className="label-wall text-[10px] mb-1">Workbench</div>
        <h1 className="font-display text-4xl md:text-5xl font-bold text-ink uppercase tracking-tight leading-none">
          Settings
        </h1>
      </div>
      {panel}
    </div>
  );
}
