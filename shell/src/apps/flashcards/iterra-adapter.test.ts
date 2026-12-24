// Contract pin — Flashcards' canonical-store adapter:
// the mirror must only manage the types it publishes (deck + card). A
// foreign flashcards-scoped entity parked by another flow (e.g. a
// flashcards:followup:* row) must survive prime + mirror — the same bug
// class that ate proof:followup:* entities before their prime was scoped.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Ent = Record<string, any>;
let puts: Ent[];
let removes: string[];
let listRows: Ent[];
let adapterOpts: any;

const installStubs = () => {
  puts = [];
  removes = [];
  listRows = [];
  adapterOpts = null;
  const mem = new Map<string, string>();
  const localStorageStub = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  };
  (globalThis as any).localStorage = localStorageStub;
  (globalThis as any).window = {
    iterra: {
      register: vi.fn(),
      adapter: (o: any) => { adapterOpts = o; },
      store: {
        put: async (e: Ent) => { puts.push(e); return { ok: true }; },
        list: async () => listRows,
        remove: async (k: string) => { removes.push(k); return { ok: true }; },
      },
      events: { emit: vi.fn() },
      links: { add: async () => ({ ok: true }) },
      courses: { resolve: async () => null },
      send: async () => ({ ok: true, delivered: 'queued' }),
      doc: () => null,
    },
    location: { search: '', href: 'http://localhost/apps/flashcards/', hash: '' },
    localStorage: localStorageStub,
    addEventListener: () => {},
    /* the app internals the adapter reaches for lazily — one live deck so
       the mirror pass has something real to publish */
    __fcApp: {
      state: {
        decks: {
          d1: {
            id: 'd1', title: 'Bio deck', createdAt: 't0',
            cards: [{ id: 'c1', q: 'Q1', a: 'A1', status: 'new' }],
          },
        },
      },
      createDeck: vi.fn(),
      newCard: vi.fn((q: string, a: string) => ({ id: 'new-card', q, a, status: 'new' })),
      diacritics: (x: any) => x,
      saveStore: vi.fn(),
      selectDeck: vi.fn(),
      renderAll: vi.fn(),
      renderLibrary: vi.fn(),
    },
  };
};

const tick = () => new Promise((r) => setTimeout(r, 10));

beforeEach(() => {
  vi.resetModules();
  installStubs();
});

describe('flashcards adapter mirror', () => {
  it('publishes live decks and cards as canonical entities', async () => {
    const { wireFlashcardsAdapter } = await import('./iterra-adapter');
    wireFlashcardsAdapter();
    await tick();
    expect(adapterOpts?.name).toBe('flashcards');
    expect(puts.find((e) => e.type === 'deck' && e.id === 'd1')).toMatchObject({
      app: 'flashcards', title: 'Bio deck', url: '/apps/flashcards/?deck=d1',
    });
    expect(puts.find((e) => e.type === 'card' && e.id === 'c1')).toMatchObject({
      data: { deckId: 'd1', status: 'new', dueAt: 0 },
    });
  });

  it('prime-prune keeps foreign flashcards:* entities — only stale decks/cards retract', async () => {
    /* the shadow seed used to list EVERY flashcards:* entity — a follow-up
       or other parked row would be mirror-pruned the moment the app woke,
       retracting an entity another flow owns (observed live with proof's
       identical prime; same class fixed here). */
    listRows = [
      { key: 'flashcards:followup:fu1', app: 'flashcards', type: 'followup', id: 'fu1', data: { status: 'open' } },
      { key: 'flashcards:deck:gone', app: 'flashcards', type: 'deck', id: 'gone', data: {} },
      { key: 'flashcards:card:gone-c', app: 'flashcards', type: 'card', id: 'gone-c', data: {} },
    ];
    const { wireFlashcardsAdapter } = await import('./iterra-adapter');
    wireFlashcardsAdapter();
    await tick();
    expect(removes).toContain('flashcards:deck:gone');
    expect(removes).toContain('flashcards:card:gone-c');
    expect(removes).not.toContain('flashcards:followup:fu1');
  });
});

describe('flashcards intakes', () => {
  it('cards.create honours deckId exactly instead of matching by title', async () => {
    const { wireFlashcardsAdapter } = await import('./iterra-adapter');
    wireFlashcardsAdapter();
    const app = (globalThis as any).window.__fcApp;
    app.state.decks.d2 = { id: 'd2', title: 'Other deck', createdAt: 't1', cards: [] };
    const res = await adapterOpts.intakes['cards.create']({
      id: 'i1', action: 'cards.create',
      payload: { deckId: 'd2', deckTitle: 'Bio deck', cards: [{ q: 'Q2', a: 'A2' }] },
    });
    expect(res.url).toBe('/apps/flashcards/?deck=d2');
    expect(app.createDeck).not.toHaveBeenCalled();
    expect(app.state.decks.d2.cards).toHaveLength(1);
    /* the title-matching deck d1 stays untouched */
    expect(app.state.decks.d1.cards).toHaveLength(1);
  });

  it('deck.delete removes the deck by id or title and explains a miss', async () => {
    const { wireFlashcardsAdapter } = await import('./iterra-adapter');
    wireFlashcardsAdapter();
    const app = (globalThis as any).window.__fcApp;
    const res = await adapterOpts.intakes['deck.delete']({
      id: 'i2', action: 'deck.delete', payload: { deckTitle: 'bio deck' },
    });
    expect(res).toMatchObject({ url: '/apps/flashcards/', navigate: false });
    expect(res.toast).toContain('deck deleted');
    expect(app.state.decks.d1).toBeUndefined();
    expect(app.saveStore).toHaveBeenCalled();
    const miss = await adapterOpts.intakes['deck.delete']({
      id: 'i3', action: 'deck.delete', payload: { deckId: 'ghost' },
    });
    expect(miss).toEqual({ url: null, toast: 'that deck no longer exists' });
  });
});
