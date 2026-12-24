// Contract pin — the terrain digest Ask iterra grounds on. The computed
// sections (Attention, Grades) are the model's only trustworthy numbers,
// so their derivation is pinned here: routine checkInPending → register
// line, gradestack pct + done-commitment grades → per-course averages.
import { describe, expect, it } from 'vitest';
import { resolveAskView, terrainDigest } from './Ask';

const ent = (over: Record<string, any>) => ({
  app: 'syllabus', type: 'commitment', id: 'x1', title: 'Thing',
  data: {}, updatedAt: 0, ...over,
}) as any;

describe('terrainDigest computed sections', () => {
  it('lists routines still open today under Attention', () => {
    const out = terrainDigest([
      ent({ app: 'rhythm', type: 'routine', id: 'r1', title: 'Yoga', data: { checkInPending: true, status: 'active' } }),
      ent({ app: 'rhythm', type: 'routine', id: 'r2', title: 'Reading', data: { checkInPending: false, status: 'active' } }),
    ], {}, {});
    expect(out).toContain('## Attention');
    expect(out).toContain('register: 1 routine still open today — Yoga');
    /* the satisfied routine stays out of the register line (it still lists
       as a filed-work row — that's the entity dump, not the computation) */
    expect(out).not.toContain('routines still open today — Yoga, Reading');
  });

  it('rolls gradestack sheets and returned commitment grades into per-course averages', () => {
    const out = terrainDigest([
      ent({ app: 'gradestack', type: 'grade', id: 'g1', title: 'Quiz 1', course: 'MTH', data: { pct: 80, needsReview: false } }),
      ent({ app: 'gradestack', type: 'grade', id: 'g2', title: 'Quiz 2', course: 'MTH', data: { pct: 90, needsReview: false } }),
      ent({ app: 'gradestack', type: 'grade', id: 'g3', title: 'Quiz 3', course: 'MTH', data: { pct: 10, needsReview: true } }),
      ent({ app: 'syllabus', type: 'commitment', id: 'k1', title: 'Essay', course: 'ENG', data: { status: 'done', grade: 95 } }),
      ent({ app: 'syllabus', type: 'commitment', id: 'k2', title: 'Problem set', course: 'ENG', data: { status: 'open', grade: 40 } }),
    ], {}, {});
    expect(out).toContain('## Grades');
    /* MTH: (80+90)/2 — the needsReview sheet is excluded */
    expect(out).toContain('MTH: 85% avg across 2 graded items');
    /* ENG: only the done commitment counts — open work isn't a returned grade */
    expect(out).toContain('ENG: 95% avg across 1 graded item');
    expect(out).not.toContain('40%');
  });

  it('rolls timer sessions into a 7-day focus total with a per-course split', () => {
    const recent = Date.now() - 2 * 86400000;
    const old = Date.now() - 30 * 86400000;
    const out = terrainDigest([
      ent({ app: 'timer', type: 'session', id: 's1', title: 'math drill', course: 'MTH', createdAt: recent, data: { minutes: 45, endedAt: recent } }),
      ent({ app: 'timer', type: 'session', id: 's2', title: 'reading', course: 'ENG', createdAt: recent, data: { minutes: 30, endedAt: recent } }),
      ent({ app: 'timer', type: 'session', id: 's3', title: 'old session', course: 'MTH', createdAt: old, data: { minutes: 500, endedAt: old } }),
      ent({ app: 'timer', type: 'session', id: 's4', title: 'no minutes', data: {} }),
    ], {}, {});
    expect(out).toContain('## Focus');
    /* 45+30 = 75m this week; the 500m month-old session and the empty one stay out */
    expect(out).toContain('last 7 days: 1h 15m across 2 sessions');
    expect(out).toContain('by course: MTH 45m · ENG 30m');
    expect(out).not.toContain('500m');
  });

  it('omits both sections when there is nothing to compute', () => {
    const out = terrainDigest([ent({ title: 'Loose note' })], {}, {});
    expect(out).not.toContain('## Attention');
    expect(out).not.toContain('## Grades');
    expect(out).toContain('Filed work');
  });
});

describe('terrainDigest current view', () => {
  it('names the active place, course context, and selected object', () => {
    const out = terrainDigest(
      [ent({ app: 'flashcards', type: 'deck', id: 'd1', title: 'Biology Deck', course: 'BIO' })],
      {},
      {},
      {
        place: { id: 'flashcards', label: 'Flashcards' },
        course: 'BIO',
        object: {
          app: 'flashcards', type: 'deck', id: 'd1', title: 'Biology Deck', course: 'BIO',
          url: '/apps/flashcards/?deck=d1', key: 'flashcards:deck:d1',
        },
      },
    );
    expect(out).toContain('## Current view');
    expect(out).toContain('place: Flashcards (flashcards)');
    expect(out).toContain('course context: BIO');
    expect(out).toContain('selected deck: Biology Deck · [Flashcards] · id=d1 · course BIO · key=flashcards:deck:d1 · /apps/flashcards/?deck=d1');
  });

  it('omits the section when no view is passed or the view is empty', () => {
    const plain = terrainDigest([ent({ title: 'Loose note' })], {}, {});
    expect(plain).not.toContain('## Current view');
    const empty = terrainDigest([ent({ title: 'Loose note' })], {}, {}, {});
    expect(empty).not.toContain('## Current view');
  });
});

describe('resolveAskView current view policy', () => {
  const deck = { app: 'flashcards', type: 'deck', id: 'd1', title: 'Biology Deck', course: 'BIO', key: 'flashcards:deck:d1', url: '/apps/flashcards/?deck=d1' };
  const session = { app: 'timer', type: 'session', id: 's1', title: 'Reading', course: 'ENG' };
  const courseEnt = { app: 'syllabus', type: 'course', id: 'c1', title: 'Cell Biology', course: 'BIO', key: 'syllabus:course:BIO' };

  it('keeps the object resolved inside the active place and drops a cross-place selection', () => {
    const timer = resolveAskView({ place: { id: 'timer', label: 'Timer' }, section: 'today', resolved: session });
    expect(timer.place).toEqual({ id: 'timer', label: 'Timer' });
    expect(timer.object?.title).toBe('Reading');
    expect(timer.course).toBe('ENG');
    const boxed = resolveAskView({ place: { id: 'boxed', label: 'Daily Board' }, section: 'today', resolved: deck });
    expect(boxed.place?.label).toBe('Daily Board');
    expect(boxed.object).toBeUndefined();
    expect(boxed.course).toBeUndefined();
  });

  it('uses a shell-section object only when it is on screen or matches the course context', () => {
    const closed = resolveAskView({ section: 'today', resolved: session });
    expect(closed.place).toEqual({ id: 'today', label: 'Today' });
    expect(closed.object).toBeUndefined();
    const open = resolveAskView({ section: 'today', detailsOpen: true, resolved: deck });
    expect(open.object?.title).toBe('Biology Deck');
    expect(open.course).toBe('BIO');
    const filtered = resolveAskView({ section: 'today', courseFilter: 'BIO', resolved: courseEnt });
    expect(filtered.object?.title).toBe('Cell Biology');
    expect(filtered.course).toBe('BIO');
    const wrongFilter = resolveAskView({ section: 'today', courseFilter: 'BIO', resolved: { ...deck, course: 'ENG' } });
    expect(wrongFilter.object).toBeUndefined();
    expect(wrongFilter.course).toBe('BIO');
  });

  it('keeps a course workspace to its own course or a record filed under it', () => {
    const own = resolveAskView({ section: 'courses', course: 'BIO', resolved: courseEnt });
    expect(own.place).toEqual({ id: 'courses', label: 'Course BIO' });
    expect(own.object?.title).toBe('Cell Biology');
    const same = resolveAskView({ section: 'courses', course: 'BIO', resolved: { ...deck, course: 'bio' } });
    expect(same.object?.title).toBe('Biology Deck');
    const stranger = resolveAskView({ section: 'courses', course: 'BIO', resolved: { ...deck, course: 'ENG' } });
    expect(stranger.object).toBeUndefined();
    expect(stranger.course).toBe('BIO');
  });

  it('ignores objects on Library and Settings unless the details panel is open', () => {
    const library = resolveAskView({ section: 'library', resolved: deck });
    expect(library.place).toEqual({ id: 'library', label: 'Library' });
    expect(library.object).toBeUndefined();
    expect(library.course).toBeUndefined();
    const open = resolveAskView({ section: 'settings', detailsOpen: true, resolved: deck });
    expect(open.object?.title).toBe('Biology Deck');
  });
});
