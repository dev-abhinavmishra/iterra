// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { PlacePortal } from './portal';

it('places settings dialogs in the visible app root, not a hidden keep-alive copy', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const hidden = document.createElement('div');
  hidden.style.display = 'none';
  hidden.innerHTML = '<div class="it-place-timer"></div>';
  const visible = document.createElement('div');
  visible.className = 'it-place-timer';
  const mount = document.createElement('div');
  visible.append(mount);
  document.body.append(hidden, visible);
  const root = createRoot(mount);
  await act(async () => root.render(<PlacePortal place="timer"><span>Confirm action</span></PlacePortal>));
  expect(hidden.textContent).not.toContain('Confirm action');
  expect(visible.textContent).toContain('Confirm action');
  await act(async () => root.unmount());
  hidden.remove();
  visible.remove();
  vi.unstubAllGlobals();
});
