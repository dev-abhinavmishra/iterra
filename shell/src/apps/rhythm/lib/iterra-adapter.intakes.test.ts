// Contract pin — rhythm's routine.* intakes against the real register
// store. Same harness as boxed's suite: window.iterra + localStorage are
// stubbed BEFORE the modules load, then vi.resetModules gives each test
// a fresh store/adapter pair.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { todayISO } from './dates';

let adapterOpts: any;
let store: typeof import('../store');

/* The uncheck handler compares against the register's LOCAL today
   (dates.ts todayISO). A UTC slice disagrees with it every evening west
   of UTC and after midnight east of it, so the fixtures flip by clock
   instead of by behavior. Use the same civil date the app uses. */

const installStubs = () => {
  adapterOpts = null;
  const mem = new Map<string, string>();
  const localStorageStub = {
    get length() { return mem.size; },
    key: (index: number) => [...mem.keys()][index] ?? null,
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  };
  (globalThis as Record<string, unknown>).localStorage = localStorageStub;
  (globalThis as Record<string, unknown>).window = {
    iterra: {
      adapter: (o: any) => { adapterOpts = o; return { name: o.name }; },
      store: {
        put: () => Promise.resolve({ ok: true }),
        get: () => Promise.resolve(null),
        list: () => Promise.resolve([]),
        remove: () => Promise.resolve({ ok: true }),
        subscribe: () => () => {},
        search: () => Promise.resolve([]),
      },
      events: { emit: () => Promise.resolve({ ok: true }), list: () => Promise.resolve([]), on: () => () => {} },
      courses: { byCode: () => Promise.resolve(null), list: () => Promise.resolve([]) },
      send: () => Promise.resolve({ ok: true, delivered: 'direct' }),
      open: () => {},
      isFramed: () => true,
    },
    localStorage: localStorageStub,
    location: { href: 'http://localhost/apps/rhythm/', search: '' },
    history: { replaceState: () => {} },
    setInterval: globalThis.setInterval,
    addEventListener: () => {},
  };
};

const mkRoutine = (id: string, over: Record<string, any> = {}) => ({
  id, name: `routine ${id}`, measure: 'check', unit: undefined,
  target: { perWeek: 7 }, weekdays: [0, 1, 2, 3, 4, 5, 6],
  status: 'active', createdAt: '2026-01-01T00:00:00Z', ...over,
});

const mkEntry = (id: string, routineId: string, date: string, over: Record<string, any> = {}) => ({
  id, routineId, date, value: 1, source: 'manual', createdAt: '2026-01-01T00:00:00Z', ...over,
});

const wire = async () => {
  vi.resetModules();
  installStubs();
  store = await import('../store');
  await import('./iterra-adapter');
  /* persist hydration + the adapter's boot drain settle over a few ticks */
  await new Promise<void>(r => setTimeout(r, 0));
  await new Promise<void>(r => setTimeout(r, 0));
};

const seed = (data: { routines?: Record<string, any>; entries?: Record<string, any> }) => {
  store.useRegister.setState({
    routines: data.routines ?? {},
    entries: data.entries ?? {},
  } as any);
};

beforeEach(async () => {
  await wire();
});

describe('routine.resume intake', () => {
  it('returns an archived routine to active', async () => {
    seed({ routines: { r1: mkRoutine('r1', { status: 'archived' }) } });
    const res = await adapterOpts.intakes['routine.resume']({
      id: 'rs1', action: 'routine.resume', payload: { routineId: 'r1' },
    });
    expect(store.useRegister.getState().routines.r1.status).toBe('active');
    expect(res.toast).toContain('back on the register');
  });

  it('resumes a paused routine and closes the pause span', async () => {
    seed({
      routines: {
        r1: mkRoutine('r1', {
          status: 'paused', pausedAt: '2026-10-01T00:00:00Z',
          pauses: [{ from: '2026-10-01' }],
        }),
      },
    });
    await adapterOpts.intakes['routine.resume']({ id: 'rs2', action: 'routine.resume', payload: { routineId: 'r1' } });
    const r = store.useRegister.getState().routines.r1 as any;
    expect(r.status).toBe('active');
    expect(r.pauses[0].to).toBeTruthy();
  });

  it('is honest about an already-active routine and a missing one', async () => {
    seed({ routines: { r1: mkRoutine('r1') } });
    const res = await adapterOpts.intakes['routine.resume']({ id: 'rs3', action: 'routine.resume', payload: { routineId: 'r1' } });
    expect(res.toast).toContain('already active');
    const gone = await adapterOpts.intakes['routine.resume']({ id: 'rs4', action: 'routine.resume', payload: { routineId: 'ghost' } });
    expect(gone).toEqual({ url: null, toast: 'that routine no longer exists' });
  });
});

describe('routine.uncheck intake', () => {
  it('removes the day\'s check-in entries and counts them', async () => {
    const today = todayISO();
    seed({
      routines: { r1: mkRoutine('r1') },
      entries: {
        e1: mkEntry('e1', 'r1', today),
        e2: mkEntry('e2', 'r1', '2026-10-01'),
        e3: mkEntry('e3', 'r2', today),
      },
    });
    const res = await adapterOpts.intakes['routine.uncheck']({ id: 'uc1', action: 'routine.uncheck', payload: { routineId: 'r1' } });
    const entries = store.useRegister.getState().entries;
    expect(entries.e1).toBeUndefined();
    expect(entries.e2).toBeDefined();   // another day untouched
    expect(entries.e3).toBeDefined();   // another routine untouched
    expect(res.toast).toContain('1 check-in removed');
    expect(res).toMatchObject({ url: null, navigate: false });
  });

  it('removes several entries for count routines in one call', async () => {
    const today = todayISO();
    seed({
      routines: { r1: mkRoutine('r1', { measure: 'count', unit: 'pages' }) },
      entries: {
        e1: mkEntry('e1', 'r1', today, { value: 10 }),
        e2: mkEntry('e2', 'r1', today, { value: 15 }),
      },
    });
    const res = await adapterOpts.intakes['routine.uncheck']({ id: 'uc2', action: 'routine.uncheck', payload: { routineId: 'r1' } });
    expect(Object.keys(store.useRegister.getState().entries)).toHaveLength(0);
    expect(res.toast).toContain('2 check-ins removed');
  });

  it('says nothing-logged, refuses the future, and explains a missing routine', async () => {
    const today = todayISO();
    seed({ routines: { r1: mkRoutine('r1') }, entries: {} });
    const none = await adapterOpts.intakes['routine.uncheck']({ id: 'uc3', action: 'routine.uncheck', payload: { routineId: 'r1' } });
    expect(none.toast).toContain('nothing logged');
    const future = await adapterOpts.intakes['routine.uncheck']({
      id: 'uc4', action: 'routine.uncheck',
      payload: { routineId: 'r1', date: '2999-01-01' },
    });
    expect(future.toast).toContain('future');
    const gone = await adapterOpts.intakes['routine.uncheck']({ id: 'uc5', action: 'routine.uncheck', payload: { routineId: 'ghost' } });
    expect(gone).toEqual({ url: null, toast: 'that routine no longer exists' });
    expect(today).toBeTruthy();
  });
});

describe('routine.update intake', () => {
  it('retunes name, weekly target and weekdays in place', async () => {
    seed({
      routines: {
        r1: mkRoutine('r1', {
          name: 'Yoga', measure: 'duration', unit: 'minutes',
          target: { perWeek: 5, perDay: 30 }, weekdays: [0, 1, 2, 3, 4, 5, 6],
        }),
      },
    });
    const res = await adapterOpts.intakes['routine.update']({
      id: 'ru1', action: 'routine.update',
      payload: { routineId: 'r1', name: 'Morning yoga', perWeek: 3, weekdays: [5, 1, 3, 1] },
    });
    const r = store.useRegister.getState().routines.r1;
    expect(r.name).toBe('Morning yoga');
    /* target merges — perDay survives a perWeek-only patch */
    expect(r.target).toEqual({ perWeek: 3, perDay: 30 });
    expect(r.weekdays).toEqual([1, 3, 5]);
    expect(res.toast).toContain('retuned');
    expect(res.url).toContain('routine=Morning%20yoga');
  });

  it('clears the schedule with an empty weekdays array and says nothing-to-change', async () => {
    seed({ routines: { r1: mkRoutine('r1', { weekdays: [1, 3] }) } });
    await adapterOpts.intakes['routine.update']({
      id: 'ru2', action: 'routine.update', payload: { routineId: 'r1', weekdays: [] },
    });
    expect(store.useRegister.getState().routines.r1.weekdays).toEqual([]);
    const empty = await adapterOpts.intakes['routine.update']({ id: 'ru3', action: 'routine.update', payload: { routineId: 'r1' } });
    expect(empty.toast).toContain('nothing to change');
    const gone = await adapterOpts.intakes['routine.update']({ id: 'ru4', action: 'routine.update', payload: { routineId: 'ghost', perWeek: 2 } });
    expect(gone).toEqual({ url: null, toast: 'that routine no longer exists' });
  });
});
