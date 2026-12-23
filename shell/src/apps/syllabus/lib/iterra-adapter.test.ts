// Contract pin — the canonical-store mirror + intakes from iterra-adapter.ts.
// Runs in plain node: window.iterra + localStorage are stubbed BEFORE the
// module under test is imported (its subscribe/adapter() calls wire at import
// time); vi.resetModules per test re-baselines the adapter's diff memory.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dueDateISO } from './utils';

let puts: any[];
let removes: string[];
let events: { type: string; payload: any }[];
let entities: Map<string, any>;
let adapterOpts: any;
let lists: (f: any) => any[];
const nativeModules: Array<typeof import('../../../integration/nativePersistence')> = [];

async function resetNativeFixture() {
  for (const native of nativeModules) await native.nativePersistenceTestReset();
  const request = indexedDB.deleteDatabase('iterra-native-state');
  await new Promise<void>((resolve, reject) => {
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset native test database.'));
    request.onblocked = () => reject(new Error('Native test database reset was blocked.'));
  });
  nativeModules.length = 0;
}

async function settleMirror() {
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  await nativeModules[0].flushNativeStore('syllabus.folio.v1');
  await new Promise<void>(resolve => setTimeout(resolve, 0));
}

const installStubs = () => {
  puts = [];
  removes = [];
  events = [];
  entities = new Map();
  adapterOpts = null;
  lists = () => [];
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
      register: vi.fn(),
      adapter: (o: any) => {
        adapterOpts = o;
        return { name: o.name };
      },
      feed: () => {},
      doc: () => ({ get: () => null, set: () => {}, setField: () => {}, subscribe: () => () => {} }),
      store: {
        put: (e: any) => {
          puts.push(e);
          entities.set(`${e.app}:${e.type}:${e.id}`, e);
          return Promise.resolve({ ok: true });
        },
        get: (k: string) => Promise.resolve(entities.get(k) ?? null),
        list: (f: any) => Promise.resolve(lists(f)),
        remove: (k: string) => {
          removes.push(k);
          entities.delete(k);
          return Promise.resolve({ ok: true });
        },
        subscribe: () => () => {},
        search: () => Promise.resolve([]),
      },
      events: {
        emit: (type: string, payload: any) => {
          events.push({ type, payload });
          return Promise.resolve({ ok: true });
        },
        list: () => Promise.resolve([]),
        on: () => () => {},
      },
      courses: { byCode: () => Promise.resolve(null), list: () => Promise.resolve([]) },
      send: () => Promise.resolve({ ok: true, delivered: 'direct', url: '/apps/timer/' }),
      open: () => {},
      isFramed: () => true,
    },
    localStorage: localStorageStub,
    location: { href: 'http://localhost/apps/syllabus/', search: '' },
    history: { replaceState: () => {} },
  };
};

const mkTerm = () =>
  ({ id: 't1', name: 'Fall 2026', startDate: '2026-09-01', endDate: '2026-12-20', timezone: 'America/New_York', createdAt: '2026-10-01T00:00:00Z' }) as any;
const mkCourse = (id: string, code: string, name = 'Calculus') =>
  ({ id, termId: 't1', name, code, color: 'navy', archived: false, createdAt: '2026-10-01T00:00:00Z' }) as any;
const mkCommitment = (id: string, courseId: string, over: Record<string, any> = {}) =>
  ({
    id, courseId, type: 'exam', title: 'Midterm', dueAt: '2026-12-01T23:59:00',
    weight: 40, estimatedMinutes: 120, loggedMinutes: 0, status: 'open',
    pinned: false, dependencies: [], createdAt: '2026-10-01T00:00:00Z', ...over,
  }) as any;
const mkBlock = (id: string, commitmentId: string, over: Record<string, any> = {}) =>
  ({
    id, commitmentId, plannedDate: '2026-10-12', plannedStart: '16:00', plannedMinutes: 45,
    state: 'planned', phase: 'review', reasons: ['seeded'], score: 10, deferCount: 0,
    order: 1, createdAt: '2026-10-01T00:00:00Z', ...over,
  }) as any;

/** seed the folio, then import the adapter fresh — its first booted pass is
 *  the baseline (mirrors everything, emits nothing). */
const seedAndWire = async (data: Record<string, any>) => {
  const { useFolio, DEFAULT_SETTINGS } = await import('../store');
  useFolio.setState({
    terms: {}, courses: {}, commitments: {}, blocks: {}, links: {}, reviews: {},
    dismissed: {}, settings: DEFAULT_SETTINGS, booted: true, ...data,
  } as any);
  const adapter = await import('./iterra-adapter');
  await settleMirror();
  return { useFolio, adapter };
};

beforeEach(async () => {
  vi.resetModules();
  installStubs();
  await resetNativeFixture();
  nativeModules.push(await import('../../../integration/nativePersistence'));
});

describe('syllabus canonical-store mirror', () => {
  it('mirrors term/course/commitment/block entities in the documented shape', async () => {
    await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
      blocks: { b1: mkBlock('b1', 'k1') },
    });

    expect(entities.get('syllabus:term:t1')).toMatchObject({
      type: 'term', id: 't1', title: 'Fall 2026',
      data: { startDate: '2026-09-01', endDate: '2026-12-20' },
    });
    const course = entities.get('syllabus:course:c1');
    expect(course).toMatchObject({ type: 'course', id: 'c1', title: 'Calculus', course: 'MTH151' });
    expect(course.data).toMatchObject({ code: 'MTH151', termId: 't1', categories: { exam: 40 } });

    const commitment = entities.get('syllabus:commitment:k1');
    expect(commitment).toMatchObject({
      type: 'commitment', id: 'k1', courseId: 'syllabus:course:c1', course: 'MTH151',
      title: 'Midterm', sub: 'exam', url: '/apps/syllabus/?commitment=k1',
    });
    expect(commitment.data).toMatchObject({ type: 'exam', status: 'open', weight: 40, estimatedMinutes: 120 });

    const block = entities.get('syllabus:block:b1');
    expect(block).toMatchObject({ type: 'block', id: 'b1', courseId: 'syllabus:course:c1', course: 'MTH151', url: '/apps/syllabus/?block=b1' });
    expect(block.data).toMatchObject({ commitmentId: 'k1', plannedDate: '2026-10-12', state: 'planned', phase: 'review' });

    expect(events).toEqual([]); // the baseline pass stays quiet
  }, 30000 /* cold module import pays seconds on a loaded disk */);

  it('puts only the changed entity on later passes', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1'), k2: mkCommitment('k2', 'c1', { title: 'Quiz' }) },
    });
    puts.length = 0;
    useFolio.setState({
      commitments: { ...useFolio.getState().commitments, k2: { ...useFolio.getState().commitments.k2, title: 'Quiz 2' } },
    } as any);
    await settleMirror();
    expect(puts.map((e) => `${e.type}:${e.id}`)).toEqual(['commitment:k2']);
  });

  it('removes entities whose records disappear', async () => {
    const { useFolio } = await seedAndWire({
      commitments: { k1: mkCommitment('k1', 'c1') },
      blocks: { b1: mkBlock('b1', 'k1') },
    });
    removes.length = 0;
    useFolio.setState({ blocks: {} } as any);
    await settleMirror();
    expect(removes).toContain('syllabus:block:b1');
    expect(entities.has('syllabus:block:b1')).toBe(false);
  });

  it('emits course.registered only for courses filed after baseline', async () => {
    const { useFolio } = await seedAndWire({ courses: { cA: mkCourse('cA', 'MTH151') } });
    useFolio.setState({
      courses: { ...useFolio.getState().courses, cB: mkCourse('cB', 'HST201', 'History') },
    } as any);
    await settleMirror();
    const reg = events.filter((e) => e.type === 'course.registered');
    expect(reg).toHaveLength(1);
    expect(reg[0].payload).toMatchObject({ courseId: 'syllabus:course:cB', course: 'HST201', title: 'History' });
  });

  it('emits assignment.completed on an open → done transition', async () => {
    const { useFolio } = await seedAndWire({
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
    });
    useFolio.getState().setCommitmentStatus('k1', 'done');
    await settleMirror();
    const done = events.filter((e) => e.type === 'assignment.completed');
    expect(done).toHaveLength(1);
    expect(done[0].payload).toMatchObject({ commitmentId: 'k1', courseId: 'syllabus:course:c1', course: 'MTH151', title: 'Midterm' });
  });

  it('emits assignment.dropped on an open → dropped transition', async () => {
    const { useFolio } = await seedAndWire({
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
    });
    useFolio.getState().setCommitmentStatus('k1', 'dropped');
    await settleMirror();
    const dropped = events.filter((e) => e.type === 'assignment.dropped');
    expect(dropped).toHaveLength(1);
    expect(dropped[0].payload).toMatchObject({ commitmentId: 'k1', course: 'MTH151', title: 'Midterm' });
    /* a drop must NOT journal as a completion — the audit trail stays honest */
    expect(events.filter((e) => e.type === 'assignment.completed')).toEqual([]);
  });

  it('emits assignment.due when a commitment moves inside the 24h window, once', async () => {
    const soon = new Date(Date.now() + 6 * 3600_000).toISOString();
    const later = new Date(Date.now() + 72 * 3600_000).toISOString();
    const { useFolio } = await seedAndWire({
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1', { dueAt: later }) },
    });
    useFolio.setState({
      commitments: { k1: { ...useFolio.getState().commitments.k1, dueAt: soon } },
    } as any);
    await settleMirror();
    const due = events.filter((e) => e.type === 'assignment.due');
    expect(due).toHaveLength(1);
    expect(due[0].payload).toMatchObject({ commitmentId: 'k1', courseId: 'syllabus:course:c1', dueAt: soon });
    events.length = 0;
    useFolio.setState({ commitments: { k1: { ...useFolio.getState().commitments.k1, weight: 41 } } } as any);
    await settleMirror();
    expect(events.filter((e) => e.type === 'assignment.due')).toEqual([]);
  });
});

describe('study-plan.request intake', () => {
  it('is registered on the adapter and generates real slips from cross-app signals', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { exam1: mkCommitment('exam1', 'c1', { title: 'Final', dueAt: '2026-12-05T23:59:00' }) },
    });
    lists = (f: any) => {
      if (f.app === 'flashcards' && f.type === 'card') {
        return [
          { id: 'card1', data: { dueAt: '2020-01-01T00:00:00Z' } },
          { id: 'card2', data: { dueAt: '2020-01-02T00:00:00Z' } },
          { id: 'card3', data: { dueAt: '2999-01-01T00:00:00Z' } }, // not due — excluded
        ];
      }
      if (f.app === 'proof') return [{ type: 'attempt', title: 'chain rule', data: { status: 'diverged' } }];
      if (f.app === 'timer' && f.type === 'session') return [{ data: { minutes: 30 } }, { data: { minutes: 40 } }];
      return [];
    };

    const handler = adapterOpts?.intakes?.['study-plan.request'];
    expect(typeof handler).toBe('function');
    const res = await handler({ id: 'in1', action: 'study-plan.request', payload: { courseId: 'syllabus:course:c1' } });
    const made = Object.values(useFolio.getState().blocks);
    expect(res).toEqual({ url: `/apps/syllabus/?block=${(made[0] as any).id}` });
    expect(made.length).toBeGreaterThan(0);
    // card pace: ceil(2 due / 40) = 1 card block/day + one weak-topic block on day 1
    expect(made.some((b: any) => b.label === 'review due cards' && b.phase === 'review')).toBe(true);
    expect(made.some((b: any) => b.label === 'weak topic: chain rule' && b.phase === 'practice')).toBe(true);
    // median session 35m → clamped into [20,60]
    expect(made.every((b: any) => b.plannedMinutes === 35)).toBe(true);
    expect(made.every((b: any) => b.commitmentId === 'exam1')).toBe(true);
    // mirrored into the canonical store by the same subscription
    expect(entities.has(`syllabus:block:${(made[0] as any).id}`)).toBe(true);
  });

  it('explains when there is nothing to plan', async () => {
    const { useFolio, adapter } = await seedAndWire({ courses: { c1: mkCourse('c1', 'MTH151') } });
    const res = await adapter.studyPlan({ id: 'in2', action: 'study-plan.request', payload: { courseId: 'syllabus:course:c1' } });
    expect(res).toEqual({ url: null, toast: 'Nothing to plan — no due cards or weak topics found for that course' });
    expect(Object.keys(useFolio.getState().blocks)).toHaveLength(0);
  });

  it('explains when the course is unknown', async () => {
    const { adapter } = await seedAndWire({});
    const res = await adapter.studyPlan({ id: 'in3', action: 'study-plan.request', payload: { courseId: 'syllabus:course:nope' } });
    expect(res).toEqual({ url: null, toast: 'No course “nope” in Planning — add it first' });
  });

  it('resolves a palette-send of the course entity itself (no payload)', async () => {
    const { adapter } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    lists = () => [];
    const res = await adapter.studyPlan({
      id: 'in4', action: 'study-plan.request', payload: {},
      entity: { type: 'course', app: 'syllabus', id: 'syllabus:course:c1', title: 'MTH151' },
    });
    /* "Nothing to plan" (not "No course") proves the entity key resolved c1 */
    expect(res).toEqual({ url: null, toast: 'Nothing to plan — no due cards or weak topics found for that course' });
  });
});

describe('block.plan intake', () => {
  it('books a plain slip and lands on it', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
    });
    const res = await adapterOpts.intakes['block.plan']({
      id: 'bp1', action: 'block.plan',
      payload: { courseId: 'syllabus:course:c1', title: 'review set', minutes: 30 },
    });
    const made = Object.values(useFolio.getState().blocks);
    expect(made).toHaveLength(1);
    expect(res.url).toBe(`/apps/syllabus/?block=${(made[0] as any).id}`);
    expect((made[0] as any).materialRef).toBeUndefined();
  });

  it('attaches a sent deck as material + scheduledFor edge', async () => {
    (globalThis.localStorage as any).setItem('cardfile.decks.v1', JSON.stringify({
      d1: { id: 'd1', title: 'Trig identities', cards: [], course: 'MTH151', flipped: false, createdAt: 1, lastStudiedAt: 0 },
    }));
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    entities.set('flashcards:deck:d1', {
      key: 'flashcards:deck:d1', app: 'flashcards', type: 'deck', id: 'd1',
      title: 'Trig identities', course: 'MTH151', url: '/apps/flashcards/?deck=d1', data: { count: 0 },
    });
    const res = await adapterOpts.intakes['block.plan']({
      id: 'bp2', action: 'block.plan',
      entity: { key: 'flashcards:deck:d1', app: 'flashcards', type: 'deck', id: 'd1' },
      payload: { courseId: 'syllabus:course:c1', minutes: 30 },
    });
    const made = Object.values(useFolio.getState().blocks);
    expect(made).toHaveLength(1);
    const b = made[0] as any;
    expect(b.materialRef).toBe('flashcards:deck:d1');
    expect(b.materialTitle).toBe('Trig identities');
    expect(res.url).toBe(`/apps/syllabus/?block=${b.id}`);
    /* the canonical block entity carries the material too */
    expect(entities.get(`syllabus:block:${b.id}`)?.data?.materialRef).toBe('flashcards:deck:d1');
  });

  it('a repeat send for the same material+day reuses the slip', async () => {
    (globalThis.localStorage as any).setItem('cardfile.decks.v1', JSON.stringify({
      d1: { id: 'd1', title: 'Trig identities', cards: [], course: 'MTH151', flipped: false, createdAt: 1, lastStudiedAt: 0 },
    }));
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    entities.set('flashcards:deck:d1', {
      key: 'flashcards:deck:d1', app: 'flashcards', type: 'deck', id: 'd1',
      title: 'Trig identities', course: 'MTH151', url: '/apps/flashcards/?deck=d1', data: { count: 0 },
    });
    const send = () => adapterOpts.intakes['block.plan']({
      id: `bp-${Math.random()}`, action: 'block.plan',
      entity: { key: 'flashcards:deck:d1', app: 'flashcards', type: 'deck', id: 'd1' },
      payload: { courseId: 'syllabus:course:c1' },
    });
    const r1 = await send();
    const r2 = await send();
    expect(Object.values(useFolio.getState().blocks)).toHaveLength(1);
    expect(r2.url).toBe(r1.url);
  });

  it('a send carrying only the entity still files under its course', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
    });
    /* palette 'send to → Planning' ships the entity with no payload course —
       the entity's own course/courseId must stand in or the send dead-ends */
    const res = await adapterOpts.intakes['block.plan']({
      id: 'bp-ent', action: 'block.plan',
      entity: { key: 'ink:note:n9', app: 'ink', type: 'note', id: 'n9', title: 'Lecture 12 notes', courseId: 'syllabus:course:c1', course: 'MTH151' },
      payload: { minutes: 30 },
    });
    const made = Object.values(useFolio.getState().blocks);
    expect(made).toHaveLength(1);
    expect(res.url).toBe(`/apps/syllabus/?block=${(made[0] as any).id}`);
  });

  it('explains when the course is unknown', async () => {
    await seedAndWire({});
    const res = await adapterOpts.intakes['block.plan']({
      id: 'bp4', action: 'block.plan', payload: { course: 'GHOST101' },
    });
    expect(res).toEqual({ url: null, toast: 'No course “GHOST101” in Planning — add it first' });
  });
});

describe('block.done intake', () => {
  const seedBlock = async (over: Record<string, any> = {}) => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
      blocks: { b1: mkBlock('b1', 'k1', { label: 'review slip', ...over }) },
    });
    return useFolio;
  };

  it('stamps a planned slip done and returns its deep link without navigating', async () => {
    const useFolio = await seedBlock();
    const res = await adapterOpts.intakes['block.done']({
      id: 'bd1', action: 'block.done', payload: { blockId: 'b1' },
    });
    const b = useFolio.getState().blocks.b1 as any;
    expect(b.state).toBe('done');
    expect(res).toEqual({
      url: '/apps/syllabus/?block=b1',
      navigate: false,
      toast: 'review slip — stamped done',
    });
    /* canonical mirror picked up the transition */
    expect(entities.get('syllabus:block:b1')?.data?.state).toBe('done');
  });

  it('resolves the block from the sent entity when payload.blockId is absent', async () => {
    const useFolio = await seedBlock();
    const res = await adapterOpts.intakes['block.done']({
      id: 'bd2', action: 'block.done',
      entity: { key: 'syllabus:block:b1', app: 'syllabus', type: 'block', id: 'b1' },
      payload: {},
    });
    expect((useFolio.getState().blocks.b1 as any).state).toBe('done');
    expect(res.url).toBe('/apps/syllabus/?block=b1');
  });

  it('is idempotent — a repeat send reports already-stamped, logs nothing twice', async () => {
    const useFolio = await seedBlock();
    await adapterOpts.intakes['block.done']({ id: 'bd3', action: 'block.done', payload: { blockId: 'b1' } });
    const logged = (useFolio.getState().commitments.k1 as any).loggedMinutes;
    const res = await adapterOpts.intakes['block.done']({ id: 'bd4', action: 'block.done', payload: { blockId: 'b1' } });
    expect((useFolio.getState().commitments.k1 as any).loggedMinutes).toBe(logged);
    expect(res.toast).toContain('already stamped');
  });

  it('refuses missed/deferred slips with a re-open hint', async () => {
    await seedBlock({ state: 'missed' });
    const res = await adapterOpts.intakes['block.done']({ id: 'bd5', action: 'block.done', payload: { blockId: 'b1' } });
    expect(res.toast).toContain('reopen it on the folio');
  });

  it('explains when the slip is gone', async () => {
    await seedBlock();
    const res = await adapterOpts.intakes['block.done']({ id: 'bd6', action: 'block.done', payload: { blockId: 'ghost' } });
    expect(res).toEqual({ url: null, toast: 'that slip no longer exists' });
  });
});

describe('block.defer intake', () => {
  const seedBlock = async (over: Record<string, any> = {}) => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
      blocks: { b1: mkBlock('b1', 'k1', { label: 'review slip', ...over }) },
    });
    return useFolio;
  };

  it('pushes a planned slip to tomorrow — stays planned, deferCount bumps', async () => {
    const useFolio = await seedBlock();
    const res = await adapterOpts.intakes['block.defer']({ id: 'df1', action: 'block.defer', payload: { blockId: 'b1' } });
    const b = useFolio.getState().blocks.b1 as any;
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    expect(b.state).toBe('planned');
    expect(b.plannedDate).toBe(tomorrow);
    expect(b.deferCount).toBe(1);
    expect(b.carriedFrom).toBe('2026-10-12');
    expect(res).toMatchObject({ url: '/apps/syllabus/?block=b1', navigate: false });
    expect(res.toast).toContain('tomorrow');
  });

  it('honors an explicit date and names it', async () => {
    const useFolio = await seedBlock();
    const res = await adapterOpts.intakes['block.defer']({
      id: 'df2', action: 'block.defer', payload: { blockId: 'b1', date: '2026-10-20' },
    });
    expect((useFolio.getState().blocks.b1 as any).plannedDate).toBe('2026-10-20');
    expect(res.toast).toContain('2026-10-20');
  });

  it('rescues a missed slip back onto tomorrow', async () => {
    const useFolio = await seedBlock({ state: 'missed' });
    await adapterOpts.intakes['block.defer']({ id: 'df3', action: 'block.defer', payload: { blockId: 'b1' } });
    const b = useFolio.getState().blocks.b1 as any;
    expect(b.state).toBe('planned');
    expect(b.plannedDate).not.toBe('2026-10-12');
  });

  it('refuses a stamped slip', async () => {
    await seedBlock({ state: 'done' });
    const res = await adapterOpts.intakes['block.defer']({ id: 'df4', action: 'block.defer', payload: { blockId: 'b1' } });
    expect(res.toast).toContain('already stamped');
  });

  it('explains when the slip is gone', async () => {
    await seedBlock();
    const res = await adapterOpts.intakes['block.defer']({ id: 'df5', action: 'block.defer', payload: { blockId: 'ghost' } });
    expect(res).toEqual({ url: null, toast: 'that slip no longer exists' });
  });
});

describe('block.move intake', () => {
  const seedBlock = async (over: Record<string, any> = {}) => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1') },
      blocks: { b1: mkBlock('b1', 'k1', { label: 'review slip', ...over }) },
    });
    return useFolio;
  };

  it('re-slots date, start and minutes in one move', async () => {
    const useFolio = await seedBlock();
    const res = await adapterOpts.intakes['block.move']({
      id: 'mv1', action: 'block.move',
      payload: { blockId: 'b1', date: '2026-10-20', start: '17:30', minutes: 90 },
    });
    const b = useFolio.getState().blocks.b1 as any;
    expect(b.plannedDate).toBe('2026-10-20');
    expect(b.plannedStart).toBe('17:30');
    expect(b.plannedMinutes).toBe(90);
    expect(b.state).toBe('planned');
    expect(b.carriedFrom).toBe('2026-10-12');
    expect(res).toMatchObject({ url: '/apps/syllabus/?block=b1', navigate: false });
    expect(res.toast).toContain('2026-10-20');
  });

  it('moves only the start when date is absent — keeps the planned date', async () => {
    const useFolio = await seedBlock();
    await adapterOpts.intakes['block.move']({
      id: 'mv2', action: 'block.move', payload: { blockId: 'b1', start: '09:15' },
    });
    const b = useFolio.getState().blocks.b1 as any;
    expect(b.plannedDate).toBe('2026-10-12');
    expect(b.plannedStart).toBe('09:15');
    expect(b.plannedMinutes).toBe(45);
  });

  it('accepts the canonical entity key when payload.blockId is absent', async () => {
    const useFolio = await seedBlock();
    await adapterOpts.intakes['block.move']({
      id: 'mv3', action: 'block.move',
      entity: { app: 'syllabus', type: 'block', id: 'syllabus:block:b1' },
      payload: { date: '2026-10-21' },
    });
    expect((useFolio.getState().blocks.b1 as any).plannedDate).toBe('2026-10-21');
  });

  it('refuses a stamped slip — it never silently un-stamps', async () => {
    const useFolio = await seedBlock({ state: 'done' });
    const res = await adapterOpts.intakes['block.move']({
      id: 'mv3b', action: 'block.move', payload: { blockId: 'b1', date: '2026-10-21' },
    });
    expect(res.toast).toContain('stamped');
    expect((useFolio.getState().blocks.b1 as any).plannedDate).toBe('2026-10-12');
  });

  it('says nothing-to-move on an empty patch and explains a missing slip', async () => {
    await seedBlock();
    const empty = await adapterOpts.intakes['block.move']({ id: 'mv4', action: 'block.move', payload: { blockId: 'b1' } });
    expect(empty.toast).toContain('nothing to move');
    const gone = await adapterOpts.intakes['block.move']({ id: 'mv5', action: 'block.move', payload: { blockId: 'ghost', date: '2026-10-20' } });
    expect(gone).toEqual({ url: null, toast: 'that slip no longer exists' });
  });
});

describe('commitment.done intake', () => {
  const seedCommitment = async (over: Record<string, any> = {}) => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1', { title: 'Problem set 4', ...over }) },
    });
    return useFolio;
  };

  it('files an open commitment done and returns its deep link without navigating', async () => {
    const useFolio = await seedCommitment();
    const res = await adapterOpts.intakes['commitment.done']({
      id: 'cd1', action: 'commitment.done', payload: { commitmentId: 'k1' },
    });
    expect((useFolio.getState().commitments.k1 as any).status).toBe('done');
    expect(res).toEqual({
      url: '/apps/syllabus/?commitment=k1',
      navigate: false,
      toast: 'Problem set 4 — filed done',
    });
    expect(entities.get('syllabus:commitment:k1')?.data?.status).toBe('done');
  });

  it('resolves the commitment from the sent entity when payload.commitmentId is absent', async () => {
    const useFolio = await seedCommitment();
    const res = await adapterOpts.intakes['commitment.done']({
      id: 'cd2', action: 'commitment.done',
      entity: { key: 'syllabus:commitment:k1', app: 'syllabus', type: 'commitment', id: 'k1' },
      payload: {},
    });
    expect((useFolio.getState().commitments.k1 as any).status).toBe('done');
    expect(res.url).toBe('/apps/syllabus/?commitment=k1');
  });

  it('is idempotent — a repeat send reports already-filed', async () => {
    await seedCommitment();
    await adapterOpts.intakes['commitment.done']({ id: 'cd3', action: 'commitment.done', payload: { commitmentId: 'k1' } });
    const res = await adapterOpts.intakes['commitment.done']({ id: 'cd4', action: 'commitment.done', payload: { commitmentId: 'k1' } });
    expect(res.toast).toContain('already filed done');
  });

  it('a weekly commitment spawns its next instance', async () => {
    const useFolio = await seedCommitment({ recurrence: 'weekly', dueAt: '2026-11-01T23:59:00' });
    await adapterOpts.intakes['commitment.done']({ id: 'cd5', action: 'commitment.done', payload: { commitmentId: 'k1' } });
    const all = Object.values(useFolio.getState().commitments) as any[];
    const spawned = all.find((c) => c.id !== 'k1');
    expect(spawned).toBeTruthy();
    expect(spawned.status).toBe('open');
    /* +7 days from the original — compare dates, not literals, so the
       assertion is timezone-proof */
    const orig = new Date('2026-11-01T23:59:00');
    const next = new Date(spawned.dueAt);
    expect(Math.round((next.getTime() - orig.getTime()) / 86400000)).toBe(7);
  });

  it('explains when the commitment is gone', async () => {
    await seedCommitment();
    const res = await adapterOpts.intakes['commitment.done']({ id: 'cd6', action: 'commitment.done', payload: { commitmentId: 'ghost' } });
    expect(res).toEqual({ url: null, toast: 'that commitment no longer exists' });
  });
});

describe('commitment.drop intake', () => {
  const seedCommitment = async (over: Record<string, any> = {}) => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1', { title: 'Extra credit draft', ...over }) },
    });
    return useFolio;
  };

  it('retires an open commitment without a grade', async () => {
    const useFolio = await seedCommitment();
    const res = await adapterOpts.intakes['commitment.drop']({
      id: 'cx1', action: 'commitment.drop', payload: { commitmentId: 'k1' },
    });
    expect((useFolio.getState().commitments.k1 as any).status).toBe('dropped');
    expect(res).toMatchObject({ url: '/apps/syllabus/?commitment=k1', navigate: false });
    expect(res.toast).toContain('dropped');
  });

  it('does not spawn a weekly recurrence on drop', async () => {
    const useFolio = await seedCommitment({ recurrence: 'weekly', dueAt: '2026-11-01T23:59:00' });
    await adapterOpts.intakes['commitment.drop']({ id: 'cx2', action: 'commitment.drop', payload: { commitmentId: 'k1' } });
    expect(Object.values(useFolio.getState().commitments)).toHaveLength(1);
  });

  it('is idempotent and refuses a done commitment', async () => {
    const useFolio = await seedCommitment();
    await adapterOpts.intakes['commitment.drop']({ id: 'cx3', action: 'commitment.drop', payload: { commitmentId: 'k1' } });
    const again = await adapterOpts.intakes['commitment.drop']({ id: 'cx4', action: 'commitment.drop', payload: { commitmentId: 'k1' } });
    expect(again.toast).toContain('already dropped');
    useFolio.getState().setCommitmentStatus('k1', 'done');
    const afterDone = await adapterOpts.intakes['commitment.drop']({ id: 'cx5', action: 'commitment.drop', payload: { commitmentId: 'k1' } });
    expect(afterDone.toast).toContain('already filed done');
  });

  it('explains when the commitment is gone', async () => {
    await seedCommitment();
    const res = await adapterOpts.intakes['commitment.drop']({ id: 'cx6', action: 'commitment.drop', payload: { commitmentId: 'ghost' } });
    expect(res).toEqual({ url: null, toast: 'that commitment no longer exists' });
  });
});

describe('commitment.file intake', () => {
  it('files a new commitment on the resolved course and lands on it', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    const res = await adapterOpts.intakes['commitment.file']({
      id: 'cf1', action: 'commitment.file',
      payload: { title: 'Problem set 4', type: 'assignment', course: 'MTH151', due: '2026-10-20', minutes: 90, weight: 10 },
    });
    const made = Object.values(useFolio.getState().commitments) as any[];
    expect(made).toHaveLength(1);
    const c = made[0];
    expect(c).toMatchObject({
      courseId: 'c1', type: 'assignment', title: 'Problem set 4',
      status: 'open', weight: 10, estimatedMinutes: 90,
    });
    /* dueAt is a UTC instant — compare the local civil day, not the prefix */
    expect(dueDateISO(c.dueAt)).toBe('2026-10-20');
    expect(res.url).toBe(`/apps/syllabus/?commitment=${c.id}`);
    /* the mirror picks it up like any other commitment */
    expect(entities.get(`syllabus:commitment:${c.id}`)).toBeTruthy();
  });

  it('accepts the canonical course key and defaults sane fields', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    const res = await adapterOpts.intakes['commitment.file']({
      id: 'cf2', action: 'commitment.file',
      payload: { title: 'Reading response', courseId: 'syllabus:course:c1' },
    });
    const c = Object.values(useFolio.getState().commitments)[0] as any;
    expect(c.type).toBe('custom');
    expect(c.weight).toBe(0);
    expect(res.url).toContain(`commitment=${c.id}`);
  });

  it('files a weekly commitment when asked and stays one-off by default', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    await adapterOpts.intakes['commitment.file']({
      id: 'cf5', action: 'commitment.file',
      payload: { title: 'Weekly reading', type: 'reading', course: 'MTH151', recurrence: 'weekly' },
    });
    await adapterOpts.intakes['commitment.file']({
      id: 'cf6', action: 'commitment.file',
      payload: { title: 'One-off quiz', type: 'quiz', course: 'MTH151' },
    });
    const all = Object.values(useFolio.getState().commitments) as any[];
    expect(all.find((c) => c.title === 'Weekly reading')?.recurrence).toBe('weekly');
    expect(all.find((c) => c.title === 'One-off quiz')?.recurrence).toBeUndefined();
  });

  it('explains a missing course or title instead of filing nothing', async () => {
    await seedAndWire({ terms: { t1: mkTerm() }, courses: { c1: mkCourse('c1', 'MTH151') } });
    const noCourse = await adapterOpts.intakes['commitment.file']({
      id: 'cf3', action: 'commitment.file', payload: { title: 'X', course: 'NOPE101' },
    });
    expect(noCourse.url).toBeNull();
    expect(noCourse.toast).toContain('NOPE101');
    const noTitle = await adapterOpts.intakes['commitment.file']({
      id: 'cf4', action: 'commitment.file', payload: { course: 'MTH151' },
    });
    expect(noTitle).toEqual({ url: null, toast: 'commitment.file needs a title' });
  });
});

describe('commitment.update intake', () => {
  const seedCommitment = async (over: Record<string, any> = {}) => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
      commitments: { k1: mkCommitment('k1', 'c1', { title: 'Problem set 4', ...over }) },
    });
    return useFolio;
  };

  it('moves the due date and keeps the commitment’s own time-of-day', async () => {
    const useFolio = await seedCommitment({ dueAt: '2026-10-20T14:30:00' });
    const res = await adapterOpts.intakes['commitment.update']({
      id: 'cu1', action: 'commitment.update', payload: { commitmentId: 'k1', due: '2026-10-27' },
    });
    const c = useFolio.getState().commitments.k1 as any;
    expect(dueDateISO(c.dueAt)).toBe('2026-10-27');
    /* the 14:30 wall-clock survives a date-only patch */
    expect(new Date(c.dueAt).getHours()).toBe(14);
    expect(res).toMatchObject({ url: '/apps/syllabus/?commitment=k1', navigate: false });
    expect(res.toast).toContain('due 2026-10-27');
  });

  it('patches title, weight and minutes together', async () => {
    const useFolio = await seedCommitment();
    const res = await adapterOpts.intakes['commitment.update']({
      id: 'cu2', action: 'commitment.update',
      entity: { key: 'syllabus:commitment:k1', app: 'syllabus', type: 'commitment', id: 'k1' },
      payload: { title: 'Problem set 4 (revised)', weight: '25', minutes: 60 },
    });
    const c = useFolio.getState().commitments.k1 as any;
    expect(c).toMatchObject({ title: 'Problem set 4 (revised)', weight: 25, estimatedMinutes: 60 });
    expect(res.toast).toContain('renamed');
  });

  it('clamps weight, ignores junk fields, and says so on an empty patch', async () => {
    const useFolio = await seedCommitment({ weight: 10 });
    await adapterOpts.intakes['commitment.update']({
      id: 'cu3', action: 'commitment.update', payload: { commitmentId: 'k1', weight: 140, status: 'done', bogus: 1 },
    });
    const c = useFolio.getState().commitments.k1 as any;
    expect(c.weight).toBe(100);
    expect(c.status).toBe('open'); /* status isn't patchable through this verb */
    const res = await adapterOpts.intakes['commitment.update']({
      id: 'cu4', action: 'commitment.update', payload: { commitmentId: 'k1', weight: 'abc', due: 'not-a-date' },
    });
    expect(res.toast).toContain('nothing to change');
  });

  it('records a returned grade as a 0–100 number and refuses letters', async () => {
    const useFolio = await seedCommitment();
    await adapterOpts.intakes['commitment.update']({
      id: 'cu6', action: 'commitment.update', payload: { commitmentId: 'k1', grade: 87 },
    });
    expect((useFolio.getState().commitments.k1 as any).grade).toBe(87);
    const bad = await adapterOpts.intakes['commitment.update']({
      id: 'cu7', action: 'commitment.update', payload: { commitmentId: 'k1', grade: 'B+' },
    });
    expect(bad.toast).toContain('0–100');
    expect((useFolio.getState().commitments.k1 as any).grade).toBe(87);
  });

  it('sets and clears recurrence through the update verb', async () => {
    const useFolio = await seedCommitment();
    await adapterOpts.intakes['commitment.update']({
      id: 'cu8', action: 'commitment.update', payload: { commitmentId: 'k1', recurrence: 'weekly' },
    });
    expect((useFolio.getState().commitments.k1 as any).recurrence).toBe('weekly');
    await adapterOpts.intakes['commitment.update']({
      id: 'cu9', action: 'commitment.update', payload: { commitmentId: 'k1', recurrence: 'none' },
    });
    expect((useFolio.getState().commitments.k1 as any).recurrence).toBeUndefined();
  });

  it('explains when the commitment is gone', async () => {
    await seedCommitment();
    const res = await adapterOpts.intakes['commitment.update']({
      id: 'cu5', action: 'commitment.update', payload: { commitmentId: 'ghost', due: '2026-10-27' },
    });
    expect(res).toEqual({ url: null, toast: 'that commitment no longer exists' });
  });
});

describe('course.file intake', () => {
  it('files a new course on the active term and lands on its dossier', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
    });
    /* seedAndWire doesn't set activeTermId — point it at t1 like boot does */
    useFolio.setState({ activeTermId: 't1' } as any);
    const res = await adapterOpts.intakes['course.file']({
      id: 'cu1', action: 'course.file',
      payload: { code: 'MTH301', name: 'Linear Algebra', instructor: 'Prof. Ray' },
    });
    const made = Object.values(useFolio.getState().courses) as any[];
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ code: 'MTH301', name: 'Linear Algebra', termId: 't1', instructor: 'Prof. Ray' });
    expect(res.url).toBe('#/c/MTH301');
    expect(entities.get(`syllabus:course:${made[0].id}`)).toBeTruthy();
  });

  it('dedupes on code and explains a missing term', async () => {
    const { useFolio } = await seedAndWire({
      terms: { t1: mkTerm() },
      courses: { c1: mkCourse('c1', 'MTH151') },
    });
    useFolio.setState({ activeTermId: 't1' } as any);
    const dup = await adapterOpts.intakes['course.file']({
      id: 'cu2', action: 'course.file', payload: { code: 'mth151', name: 'Whatever' },
    });
    expect(dup.toast).toContain('already filed');
    expect(Object.keys(useFolio.getState().courses)).toHaveLength(1);

    /* no active term and none named → honest decline, nothing filed */
    useFolio.setState({ activeTermId: null } as any);
    const noTerm = await adapterOpts.intakes['course.file']({
      id: 'cu3', action: 'course.file', payload: { code: 'PHY101', name: 'Physics' },
    });
    expect(noTerm.url).toBeNull();
    expect(noTerm.toast).toContain('term');
  });
});
