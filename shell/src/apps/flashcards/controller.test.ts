// @vitest-environment jsdom
/* Smoke coverage for the two study modes ported from apps/flashcards/app.js:
   adaptive (Learn) and match. Mounts the real markup + controller against a
   seeded library — no terrain integration, so the standalone paths run. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FLASHCARDS_MARKUP } from './markup';
import { mountFlashcards } from './controller';

const CARDS = [
  { id: 'c1', q: 'mitochondria', a: 'powerhouse of the cell', ex: '', starred: false, status: 'new' },
  { id: 'c2', q: 'nucleus', a: 'control center', ex: '', starred: false, status: 'new' },
  { id: 'c3', q: 'ribosome', a: 'protein factory', ex: '', starred: false, status: 'new' },
];

function seedLibrary(cards = CARDS) {
  localStorage.clear();
  localStorage.setItem('cardfile.decks.v1', JSON.stringify({
    d1: {
      id: 'd1', title: 'Cell bio', cards: cards.map(c => ({ ...c })),
      flipped: false, createdAt: Date.now(), lastStudiedAt: 0,
    },
  }));
  localStorage.setItem('cardfile.lastDeck', 'd1');
}

function mount() {
  const root = document.createElement('div');
  root.innerHTML = FLASHCARDS_MARKUP;
  document.body.appendChild(root);
  mountFlashcards(root, '');
  return root;
}

const $ = (sel: string, root: HTMLElement) => root.querySelector(sel) as HTMLElement;
const optionText = (btn: Element) => [...btn.querySelectorAll('span')].pop()!.textContent;
const tileWithText = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll<HTMLElement>('#match-grid [data-tile]')]
    .find(b => b.textContent?.includes(text));

beforeEach(() => {
  seedLibrary();
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: false, media: q, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false,
  }));
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0) as unknown as number);
  vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
});

describe('flashcards controller — adaptive + match modes', () => {
  it('adaptive (Learn) deals a multiple-choice step and advances on a correct pick', () => {
    const root = mount();
    expect($('#stage-adaptive', root)).toBeTruthy();
    expect($('#stage-match', root)).toBeTruthy();
    expect($('#stage-adaptive', root).hidden).toBe(true);

    ($('.mode-tab[data-mode="adaptive"]', root) as HTMLElement).click();
    expect($('#stage-adaptive', root).hidden).toBe(false);
    // the Learn tab is adaptive; self-grading recall moved to Recall
    expect($('.mode-tab[data-mode="adaptive"]', root).textContent).toBe('Learn');
    expect($('.mode-tab[data-mode="learn"]', root).textContent).toBe('Recall');

    const panel = $('#adaptive-content', root);
    expect(panel.querySelector('.study-panel')).toBeTruthy();
    const opts = [...panel.querySelectorAll<HTMLElement>('.quiz-opt')];
    expect(opts.length).toBeGreaterThanOrEqual(2);
    const front = panel.querySelector('.study-question')!.textContent!;
    const card = CARDS.find(c => c.q === front || c.a === front)!;
    expect(card).toBeTruthy();

    const right = card.q === front ? card.a : card.q;
    const rightIdx = opts.findIndex(b => optionText(b) === right);
    // keyboard path: the digit key picks the highlighted-choice equivalent
    document.dispatchEvent(new KeyboardEvent('keydown', { key: String(rightIdx + 1) }));
    expect(panel.querySelector('.adaptive-feedback.good')).toBeTruthy();

    // Enter continues once feedback is up
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(panel.querySelector('.adaptive-feedback')).toBeFalsy();
    expect(panel.querySelector('.study-question')).toBeTruthy();
  });

  it('adaptive falls back to typed recall when the deck has no distractors', () => {
    seedLibrary([CARDS[0]]);
    const root = mount();
    ($('.mode-tab[data-mode="adaptive"]', root) as HTMLElement).click();
    expect($('#adaptive-content', root).querySelector('#adaptive-form')).toBeTruthy();
  });

  it('match mode deals pairs and resolves hits and misses', () => {
    const root = mount();
    ($('.mode-tab[data-mode="match"]', root) as HTMLElement).click();
    expect($('#stage-match', root).hidden).toBe(false);

    const tiles = $('#match-grid', root).querySelectorAll('[data-tile]');
    expect(tiles.length).toBe(6); // 3 unique cards → 3 pairs
    expect($('#match-progress', root).textContent).toContain('/ 3 pairs');

    tileWithText(root, 'mitochondria')!.click();
    tileWithText(root, 'powerhouse')!.click();
    expect($('#match-message', root).textContent).toBe('Matched!');
    expect($('#match-progress', root).textContent).toContain('1 / 3 pairs');

    tileWithText(root, 'nucleus')!.click();
    tileWithText(root, 'protein factory')!.click();
    expect($('#match-message', root).textContent).toContain('Not a match');

    // leave match mode so the rAF clock disarms before teardown
    ($('.mode-tab[data-mode="review"]', root) as HTMLElement).click();
  });
});
