// Contract pin — boxed's canonical-store mirror + intakes from
// iterra-adapter.ts. Same pattern as the syllabus suite: window.iterra and
// localStorage are stubbed BEFORE the module under test is imported. The
// board store is a module singleton, so the store module is imported
// dynamically AFTER vi.resetModules — the static-import board would be a
// different instance than the one the fresh adapter sees.
import { beforeEach, describe, expect, it, vi } from 'vitest';

let puts: any[];
let adapterOpts: any;
let store: typeof import('./store');

const installStubs = () => {
  puts = [];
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
      adapter: (o: any) => {
        adapterOpts = o;
        return { name: o.name };
      },
      store: {
        put: (e: any) => {
          puts.push(e);
          return Promise.resolve({ ok: true });
        },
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
    location: { href: 'http://localhost/apps/boxed/', search: '' },
    history: { replaceState: () => {} },
  };
};

const wire = async () => {
  vi.resetModules();
  installStubs();
  store = await import('./store');
  store.board.mutate(() => ({
    date: store.todayKey(),
    days: {},
    dayStart: 6,
    dayEnd: 23,
    past: [],
    future: [],
  }));
  await import('./iterra-adapter');
  await new Promise<void>(r => setTimeout(r, 0));
};

beforeEach(async () => {
  await wire();
});

describe('boxed task.* intakes', () => {
  it('task.remove deletes by bare taskId and by composite entity id', async () => {
    const { board, todayKey } = store;
    const { ids } = board.addTasks([{ title: 'strike this' }], todayKey());
    board.addTasks([{ title: 'keep this' }], '2026-11-20');
    const res = await adapterOpts.intakes['task.remove']({
      id: 'tr1', action: 'task.remove', payload: { taskId: ids[0] },
    });
    expect(board.getState().days[todayKey()].tasks[ids[0]]).toBeUndefined();
    expect(res.toast).toContain('strike this');
    /* composite '<date>:<id>' entity form resolves both halves */
    const fut = board.getState().days['2026-11-20'];
    const futId = fut.dumpOrder[0];
    const res2 = await adapterOpts.intakes['task.remove']({
      id: 'tr2', action: 'task.remove',
      entity: { app: 'boxed', type: 'task', id: `2026-11-20:${futId}`, title: 'keep this' },
      payload: {},
    });
    expect(board.getState().days['2026-11-20'].tasks[futId]).toBeUndefined();
    expect(res2.url).toBe('/apps/boxed/?date=2026-11-20');
    expect(res2.navigate).toBe(false);
  });

  it('task.remove deletes a task addressed only by title', async () => {
    const { board, todayKey } = store;
    const { ids } = board.addTasks([{ title: 'Essay draft' }], todayKey());
    const res = await adapterOpts.intakes['task.remove']({
      id: 'tr-title', action: 'task.remove', payload: { title: 'essay draft' },
    });
    expect(board.getState().days[todayKey()].tasks[ids[0]]).toBeUndefined();
    expect(res.toast).toContain('Essay draft');
  });

  it('task.remove explains a miss honestly', async () => {
    const res = await adapterOpts.intakes['task.remove']({
      id: 'tr3', action: 'task.remove', payload: { taskId: 'ghost' },
    });
    expect(res).toEqual({ url: null, toast: 'that task isn’t on the board' });
  });

  it('task.promote moves dump → top and is idempotent', async () => {
    const { board, todayKey } = store;
    const { ids } = board.addTasks([{ title: 'make it priority' }], todayKey());
    const res = await adapterOpts.intakes['task.promote']({
      id: 'tp1', action: 'task.promote', payload: { taskId: ids[0] },
    });
    const b = board.getState().days[todayKey()];
    expect(b.tasks[ids[0]].zone).toBe('top');
    expect(b.topOrder).toContain(ids[0]);
    expect(res.toast).toContain('top items');
    const again = await adapterOpts.intakes['task.promote']({
      id: 'tp2', action: 'task.promote', payload: { taskId: ids[0], zone: 'top' },
    });
    expect(again.toast).toContain('already there');
  });

  it('task.schedule books a time box for a title it hasn’t seen', async () => {
    const { board, todayKey } = store;
    const res = await adapterOpts.intakes['task.schedule']({
      id: 'ts1', action: 'task.schedule',
      payload: { title: 'deep work on MTH', date: todayKey(), start: '16:00', minutes: 45 },
    });
    const b = board.getState().days[todayKey()];
    const tid = b.dumpOrder[0];
    expect(b.tasks[tid]?.title).toBe('deep work on MTH');
    const blk = Object.values(b.blocks).find((x: any) => x.taskId === tid) as any;
    expect(blk).toBeTruthy();
    expect(blk.status).toBe('planned');
    expect(res.url).toContain('focusBlock=');
  });

  it('task.schedule finds an existing task by title, case-insensitively', async () => {
    const { board, todayKey } = store;
    board.addTasks([{ title: 'essay draft' }], todayKey());
    const res = await adapterOpts.intakes['task.schedule']({
      id: 'ts2', action: 'task.schedule',
      payload: { title: 'Essay Draft', start: '09:00', minutes: 60 },
    });
    const b = board.getState().days[todayKey()];
    expect(Object.keys(b.blocks)).toHaveLength(1);
    expect(b.dumpOrder).toHaveLength(1); /* no duplicate task was filed */
    expect(res.toast).toContain('essay draft');
  });

  it('task.done stamps the day’s block and is idempotent', async () => {
    const { board, todayKey } = store;
    const { ids } = board.addTasks([{ title: 'finish essay' }], todayKey());
    board.scheduleTask(ids[0], 16 * 60, 45, { date: todayKey() });
    const res = await adapterOpts.intakes['task.done']({
      id: 'td1', action: 'task.done', payload: { taskId: ids[0] },
    });
    const b = board.getState().days[todayKey()];
    const blk = Object.values(b.blocks).find((x: any) => x.taskId === ids[0]) as any;
    expect(blk.status).toBe('done');
    expect(blk.actualEnd).toBeGreaterThan(0);
    expect(res.toast).toContain('finish essay');
    const again = await adapterOpts.intakes['task.done']({
      id: 'td2', action: 'task.done', payload: { title: 'Finish Essay' },
    });
    expect(again.toast).toContain('already done');
  });

  it('task.done refuses an unboxed task honestly and writes other dates', async () => {
    const { board, todayKey } = store;
    const { ids } = board.addTasks([{ title: 'loose end' }], todayKey());
    const miss = await adapterOpts.intakes['task.done']({
      id: 'td3', action: 'task.done', payload: { taskId: ids[0] },
    });
    expect(miss.toast).toContain('not boxed');
    /* a future-dated block resolves through the date param, not the active board */
    const fut = '2026-11-20';
    const { ids: fids } = board.addTasks([{ title: 'friday box' }], fut);
    board.scheduleTask(fids[0], 10 * 60, 30, { date: fut });
    const res = await adapterOpts.intakes['task.done']({
      id: 'td4', action: 'task.done',
      entity: { app: 'boxed', type: 'task', id: `${fut}:${fids[0]}`, title: 'friday box' },
      payload: {},
    });
    const fb = board.getState().days[fut];
    const fblk = Object.values(fb.blocks).find((x: any) => x.taskId === fids[0]) as any;
    expect(fblk.status).toBe('done');
    expect(res.url).toContain(`date=${fut}`);
  });
});
