// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Search } from './Search';
import type { StoreEntity } from './hub';

/* Palette keyboard contract: Escape must dismiss from anywhere inside the
   panel (not just the input), and ⌘/Ctrl+Enter stages an entity hit for
   batch send — the keyboard path to Shift+click. */

const ENTITY: StoreEntity = {
  key: 'ink:note:m1',
  app: 'ink',
  type: 'note',
  id: 'm1',
  title: 'Molecule notes',
  url: '#/p/ink?p=m1',
  updatedAt: Date.now(),
};

let host: HTMLDivElement;
let root: Root;
let onClose: ReturnType<typeof vi.fn>;
let onGo: ReturnType<typeof vi.fn>;

function render(open = true) {
  act(() => {
    root.render(
      <Search
        indexes={{}}
        entities={[ENTITY]}
        open={open}
        onClose={onClose}
        onGo={onGo}
      />,
    );
  });
}

function keydown(target: Element | Document, init: KeyboardEventInit) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  });
}

function setQuery(value: string) {
  const input = host.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  return input;
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  onClose = vi.fn();
  onGo = vi.fn();
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it('closes on Escape even when focus sits on a result-row button', () => {
  render();
  const openBtn = host.querySelector<HTMLButtonElement>('button[aria-label^="Open "]')!;
  expect(openBtn).toBeTruthy();
  openBtn.focus();
  keydown(openBtn, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledOnce();
});

it('stages the highlighted entity with ⌘Enter and shows the batch bar', () => {
  render();
  const input = setQuery('molecule');
  /* the entity hit is the only match — sel defaults to 0 */
  keydown(input, { key: 'Enter', metaKey: true });
  expect(host.textContent).toContain('1 selected');
  expect(onGo).not.toHaveBeenCalled();
  expect(onClose).not.toHaveBeenCalled();

  /* ⌘Enter again unstages it */
  keydown(input, { key: 'Enter', metaKey: true });
  expect(host.textContent).not.toContain('1 selected');
});

it('plain Enter still opens the highlighted hit', () => {
  render();
  setQuery('molecule');
  const input = host.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  keydown(input, { key: 'Enter' });
  expect(onGo).toHaveBeenCalledWith('#/p/ink?p=m1');
  expect(onClose).toHaveBeenCalledOnce();
});
