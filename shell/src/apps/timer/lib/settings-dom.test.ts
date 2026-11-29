// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { applySettings } from './settings';

afterEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  delete (window as Window & { __iterraIntegrated?: boolean }).__iterraIntegrated;
});

it('updates both the kept-alive Timer and its separate settings page', () => {
  (window as Window & { __iterraIntegrated?: boolean }).__iterraIntegrated = true;
  localStorage.setItem('iterra.v1.theme', 'graphite');
  document.body.innerHTML = '<div class="it-place-timer"></div><div class="it-place-timer"></div>';
  applySettings();
  const roots = [...document.querySelectorAll<HTMLElement>('.it-place-timer')];
  expect(roots.map(root => root.dataset.theme)).toEqual(['night', 'night']);
});
