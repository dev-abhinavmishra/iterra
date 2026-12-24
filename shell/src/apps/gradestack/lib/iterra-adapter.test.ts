// Contract pin — the canonical-store mirror + intakes from iterra-adapter.ts.
// Runs in plain node: window.iterra + localStorage are stubbed BEFORE the
// module under test is imported (its subscribe/adapter() calls wire at import
// time); vi.resetModules per test re-baselines the adapter's diff memory.
import { beforeEach, describe, expect, it, vi } from 'vitest';

let puts: any[];
let removes: string[];
let events: { type: string; payload: any }[];
let entities: Map<string, any>;
let adapterOpts: any;
let byCode: (code: string) => Promise<any>;
let getImpl: (key: string) => Promise<any>;
let listImpl: (f: any) => any[];

const installStubs = () => {
  puts = [];
  removes = [];
  events = [];
  entities = new Map();
  adapterOpts = null;
  byCode = () => Promise.resolve(null);
  getImpl = () => Promise.resolve(null);
  listImpl = () => [];
  const mem = new Map<string, string>();
  const localStorageStub = {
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
        get: (k: string) => getImpl(k),
        list: (f: any) => Promise.resolve(listImpl(f)),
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
      courses: { byCode: (code: string) => byCode(code), list: () => Promise.resolve([]) },
      send: () => Promise.resolve({ ok: true, delivered: 'direct', url: '/apps/timer/' }),
      open: () => {},
      isFramed: () => true,
    },
    localStorage: localStorageStub,
    location: { href: 'http://localhost/apps/gradestack/', search: '' },
    history: { replaceState: () => {} },
  };
};

const mkTest = (id: string, name: string, courseName = 'MTH') =>
  ({ id, name, courseName, date: '2026-10-01', numQuestions: 5, format: 'A-D' as const, includeStudentId: false, createdAt: Date.parse('2026-10-01') });
const mkScan = (id: string, testId: string, over: Record<string, any> = {}) =>
  ({
    id, testId, studentId: 's1', studentName: 'Ada Lovelace', rawScore: 4, maxScore: 5,
    percentage: 80, grade: 'B', needsReview: false, createdAt: Date.parse('2026-10-02'), ...over,
  });
const tick = () => new Promise((r) => setTimeout(r, 10));

const seedAndWire = async (data: Record<string, any>) => {
  const { useStore } = await import('../store');
  useStore.setState({ tests: [], scans: [], _mergedIds: null, ...data } as any);
  const adapter = await import('./iterra-adapter');
  return { useStore, adapter };
};

beforeEach(() => {
  vi.resetModules();
  installStubs();
});

describe('gradestack canonical-store mirror', () => {
  /* First test in the worker pays the cold dynamic-import of ../store
     (zustand persist + the whole firebase SDK graph) inside the timed body —
     flaky past the 5s default under load, so it gets a generous budget.
     Nothing here asserts timing; later tests share the warm module cache. */
  it('mirrors assessments + scored sheets in the documented shape', async () => {
    await seedAndWire({
      tests: [mkTest('t1', 'Quiz 1')],
      scans: [mkScan('s1', 't1'), mkScan('s2', 't1', { needsReview: true, studentName: 'Grace Hopper' })],
    });

    const assessment = entities.get('gradestack:assessment:t1');
    expect(assessment).toMatchObject({
      type: 'assessment', id: 't1', title: 'Quiz 1', course: 'MTH',
      sub: '2 marked', url: '/apps/gradestack/?assessment=t1',
    });
    expect(assessment.data).toMatchObject({ numQuestions: 5, format: 'A-D', courseName: 'MTH' });

    const grade = entities.get('gradestack:grade:s1');
    expect(grade).toMatchObject({
      type: 'grade', id: 's1', title: 'Quiz 1', course: 'MTH', sub: 'Ada Lovelace',
      url: '/apps/gradestack/scan?testId=t1&scanId=s1',
    });
    expect(grade.data).toMatchObject({ score: 4, max: 5, pct: 80, grade: 'B', testId: 't1' });
    expect(grade.data.enteredAt).toBe('2026-10-02T00:00:00.000Z');
    expect(entities.get('gradestack:grade:s2').data.needsReview).toBe(true);

    expect(events).toEqual([]); // baseline stays quiet
  }, 90000);

  it('resolves courseId lazily through courses.byCode', async () => {
    byCode = (code: string) =>
      Promise.resolve(code.toLowerCase() === 'mth' ? { key: 'syllabus:course:c1', type: 'course' } : null);
    await seedAndWire({ tests: [mkTest('t1', 'Quiz 1')], scans: [mkScan('s1', 't1')] });
    await tick(); // byCode resolves → scheduled re-mirror stamps courseId
    expect(entities.get('gradestack:assessment:t1').courseId).toBe('syllabus:course:c1');
    expect(entities.get('gradestack:grade:s1').courseId).toBe('syllabus:course:c1');
  });

  it('never fabricates a courseId — unresolved stays absent and retried', async () => {
    await seedAndWire({ tests: [mkTest('t1', 'Quiz 1')], scans: [mkScan('s1', 't1')] });
    await tick();
    expect(entities.get('gradestack:grade:s1').courseId).toBeUndefined();
    // syllabus publishes later → next pass picks it up
    byCode = () => Promise.resolve({ key: 'syllabus:course:c9', type: 'course' });
    const { useStore } = await import('../store');
    useStore.setState({ tests: [...useStore.getState().tests] } as any);
    await tick();
    expect(entities.get('gradestack:grade:s1').courseId).toBe('syllabus:course:c9');
  });

  it('emits grade.entered for newly marked clean sheets, suppressed for merged ids', async () => {
    const { useStore } = await seedAndWire({ tests: [mkTest('t1', 'Quiz 1')] });
    await useStore.getState().addScan(mkScan('s1', 't1') as any);
    const newId = useStore.getState().scans[0].id; // addScan mints its own id
    const entered = events.filter((e) => e.type === 'grade.entered');
    expect(entered).toHaveLength(1);
    expect(entered[0].payload).toMatchObject({
      gradeId: newId, course: 'MTH', score: 80,
      text: 'grade entered: Quiz 1',
      url: `/apps/gradestack/scan?testId=t1&scanId=${newId}`,
    });
    // a bulk-synced scan is put into the store but not announced
    events.length = 0;
    useStore.getState().mergeRemote([], [mkScan('sM', 't1') as any]);
    expect(events.filter((e) => e.type === 'grade.entered')).toEqual([]);
    expect(entities.has('gradestack:grade:sM')).toBe(true);
  });

  it('emits grade.entered when a flagged sheet clears review', async () => {
    const { useStore } = await seedAndWire({
      tests: [mkTest('t1', 'Quiz 1')],
      scans: [mkScan('s1', 't1', { needsReview: true })],
    });
    await useStore.getState().updateScan('s1', { needsReview: false });
    const entered = events.filter((e) => e.type === 'grade.entered');
    expect(entered).toHaveLength(1);
    expect(entered[0].payload.gradeId).toBe('s1');
  });

  it('does not announce a sheet that stays flagged', async () => {
    const { useStore } = await seedAndWire({ tests: [mkTest('t1', 'Quiz 1')] });
    await useStore.getState().addScan(mkScan('s1', 't1', { needsReview: true }) as any);
    expect(events.filter((e) => e.type === 'grade.entered')).toEqual([]);
  });
});

describe('weights.import intake', () => {
  it('is registered and applies registry categories to matching tests', async () => {
    getImpl = (key: string) =>
      Promise.resolve(
        key === 'syllabus:course:c1'
          ? { key, type: 'course', course: 'MTH', data: { code: 'MTH', categories: { exam: 50, assignment: 30 } } }
          : null,
      );
    const { useStore } = await seedAndWire({
      tests: [mkTest('t1', 'Quiz 1', 'MTH'), mkTest('t2', 'Essay 1', 'ENG')],
    });
    const handler = adapterOpts?.intakes?.['weights.import'];
    expect(typeof handler).toBe('function');
    const res = await handler({ id: 'w1', action: 'weights.import', payload: { courseId: 'syllabus:course:c1' } });
    expect(res).toEqual({ url: '/apps/gradestack/?assessment=t1' });
    const tests = useStore.getState().tests;
    expect(tests.find((t) => t.id === 't1')?.weights).toEqual({ exam: 50, assignment: 30 });
    expect(tests.find((t) => t.id === 't2')?.weights).toBeUndefined();
  });

  it('explains when the course carries no weights', async () => {
    getImpl = () => Promise.resolve({ key: 'syllabus:course:c1', type: 'course', course: 'MTH', data: { code: 'MTH' } });
    await seedAndWire({ tests: [mkTest('t1', 'Quiz 1', 'MTH')] });
    const res = await adapterOpts.intakes['weights.import']({ id: 'w2', action: 'weights.import', payload: { courseId: 'syllabus:course:c1' } });
    expect(res).toEqual({ url: null, toast: 'No category weights on that course to import' });
  });

  it('explains when no test matches the course', async () => {
    getImpl = () => Promise.resolve({ key: 'syllabus:course:c1', type: 'course', course: 'BIO', data: { code: 'BIO', categories: { exam: 100 } } });
    await seedAndWire({ tests: [mkTest('t1', 'Quiz 1', 'MTH')] });
    const res = await adapterOpts.intakes['weights.import']({ id: 'w3', action: 'weights.import', payload: { courseId: 'syllabus:course:c1' } });
    expect(res).toEqual({ url: null, toast: 'No GradeStack assessment is bound to that course yet' });
  });

  it('resolves a bare course code and an entity-only send', async () => {
    byCode = (code: string) => Promise.resolve(
      code === 'MTH'
        ? { key: 'syllabus:course:c1', type: 'course', course: 'MTH', data: { code: 'MTH', categories: { exam: 60 } } }
        : null,
    );
    const { useStore } = await seedAndWire({ tests: [mkTest('t1', 'Quiz 1', 'MTH')] });
    const byCodeRes = await adapterOpts.intakes['weights.import']({
      id: 'w4', action: 'weights.import', payload: { courseId: 'MTH' },
    });
    expect(byCodeRes).toEqual({ url: '/apps/gradestack/?assessment=t1' });
    expect(useStore.getState().tests.find((t) => t.id === 't1')?.weights).toEqual({ exam: 60 });

    const entityRes = await adapterOpts.intakes['weights.import']({
      id: 'w5', action: 'weights.import',
      entity: { app: 'syllabus', type: 'course', id: 'c1', title: 'MTH', course: 'MTH' },
      payload: {},
    });
    expect(entityRes).toEqual({ url: '/apps/gradestack/?assessment=t1' });
  });
});

describe('test.create + grade.enter intakes', () => {
  it('files a new assessment and returns its assessment link', async () => {
    const { useStore } = await seedAndWire({ tests: [], scans: [] });
    const res = await adapterOpts.intakes['test.create']({
      id: 'tc1', action: 'test.create',
      payload: { name: 'Midterm', course: 'MTH', numQuestions: 20, format: 'A-D' },
    });
    expect(res.toast).toContain('Midterm');
    expect(res.url).toMatch(/^\/apps\/gradestack\/\?assessment=/);
    const tests = useStore.getState().tests;
    expect(tests).toHaveLength(1);
    expect(tests[0]).toMatchObject({ name: 'Midterm', courseName: 'MTH', numQuestions: 20, format: 'A-D' });
  });

  it('explains a missing name instead of filing a blank assessment', async () => {
    await seedAndWire({ tests: [], scans: [] });
    const res = await adapterOpts.intakes['test.create']({ id: 'tc2', action: 'test.create', payload: {} });
    expect(res).toEqual({ url: null, toast: 'test.create needs a name — nothing filed' });
  });

  it('records a score against a named assessment and computes pct + letter', async () => {
    const { useStore } = await seedAndWire({ tests: [mkTest('t1', 'Bio quiz', 'BIO')], scans: [] });
    const res = await adapterOpts.intakes['grade.enter']({
      id: 'ge1', action: 'grade.enter',
      payload: { testName: 'bio quiz', studentName: 'Ada', rawScore: 4, maxScore: 5 },
    });
    expect(res.url).toBe('/apps/gradestack/?assessment=t1');
    expect(res.toast).toContain('4/5 (80%, B)');
    const scans = useStore.getState().scans;
    expect(scans).toHaveLength(1);
    expect(scans[0]).toMatchObject({ testId: 't1', studentName: 'Ada', percentage: 80, grade: 'B', needsReview: false });
  });

  it('refuses a missing assessment or score honestly', async () => {
    await seedAndWire({ tests: [mkTest('t1', 'Bio quiz', 'BIO')], scans: [] });
    const noTest = await adapterOpts.intakes['grade.enter']({
      id: 'ge2', action: 'grade.enter', payload: { testName: 'ghost', rawScore: 3 },
    });
    expect(noTest.url).toBeNull();
    expect(noTest.toast).toContain('needs a testId');
    const noScore = await adapterOpts.intakes['grade.enter']({
      id: 'ge3', action: 'grade.enter', payload: { testId: 't1' },
    });
    expect(noScore.url).toBeNull();
    expect(noScore.toast).toContain('numeric score');
  });
});
