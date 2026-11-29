// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import MarginToolSettings from './margin';

const storage = vi.hoisted(() => ({
  initDB: vi.fn(async () => {}), migrateFromLocalStorage: vi.fn(async () => {}),
  getSettings: vi.fn(async () => null), saveSettings: vi.fn(async () => {}), clearAllNotes: vi.fn(async () => {}),
}));
vi.mock('../../apps/margin/services/storageService', () => storage);
vi.mock('../../apps/margin/views/SettingsView', () => ({
  default: ({ settings, onUpdateSettings }: { settings: { compactMode: boolean }; onUpdateSettings: (value: unknown) => void }) =>
    <button onClick={() => onUpdateSettings({ ...settings, compactMode: true })}>Change density</button>,
}));

afterEach(() => { localStorage.clear(); vi.unstubAllGlobals(); });

it('applies the workspace theme after loading and notifies an already-open app after saving', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.setItem('iterra.v1.theme', 'graphite');
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const notified = vi.fn();
  window.addEventListener('iterra:margin-settings-changed', notified);
  await act(async () => { root.render(<MarginToolSettings />); await Promise.resolve(); });
  expect(host.querySelector('.it-place-margin')?.classList.contains('dark')).toBe(true);
  await act(async () => { host.querySelector('button')!.click(); await Promise.resolve(); });
  expect(storage.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ compactMode: true }));
  expect(notified).toHaveBeenCalled();
  await act(async () => root.unmount());
  window.removeEventListener('iterra:margin-settings-changed', notified);
  host.remove();
});
