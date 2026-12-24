// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  agentChat,
  describeAction,
  executeAgentAction,
  lookupEntities,
  needsConfirm,
  sanitizeAgentActions,
  sanitizeOpenUrl,
} from './agent';

afterEach(() => {
  vi.unstubAllGlobals();
  delete (window as any).iterra;
});

describe('sanitizeAgentActions', () => {
  it('keeps valid send and open actions', () => {
    const out = sanitizeAgentActions([
      { kind: 'send', to: 'syllabus', action: 'block.plan', payload: { title: 'review', course: 'MTH' }, label: 'Book review' },
      { kind: 'open', url: '#/p/timer', label: 'Open timer' },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ kind: 'send', to: 'syllabus', action: 'block.plan' });
    expect(out[1]).toMatchObject({ kind: 'open', url: '#/p/timer' });
  });

  it('drops sends to unknown places or unknown intakes', () => {
    const out = sanitizeAgentActions([
      { kind: 'send', to: 'nowhere', action: 'block.plan' },
      { kind: 'send', to: 'syllabus', action: 'delete.everything' },
      { kind: 'send', to: 'timer', action: 'block.plan' }, // real intake, wrong place
      { kind: 'send', to: 'timer', action: 'timer.start' }, // valid
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ to: 'timer', action: 'timer.start' });
  });

  it('strips forged entity keys and oversized payloads', () => {
    const [a] = sanitizeAgentActions([
      {
        kind: 'send', to: 'boxed', action: 'task.add',
        entity: { app: 'boxed', type: 'task', id: 't1', key: 'boxed:task:evil', title: 'Essay' },
        payload: { title: 'x'.repeat(20000) },
      },
    ]);
    expect(a.kind === 'send' && a.entity).toMatchObject({ id: 't1', title: 'Essay' });
    expect(a.kind === 'send' && a.entity && 'key' in a.entity).toBe(false);
    expect(a.kind === 'send' && a.payload).toBeUndefined();
  });

  it('drops entities missing the hub-required app/type/id but keeps the action', () => {
    const [a] = sanitizeAgentActions([
      {
        kind: 'send', to: 'syllabus', action: 'commitment.file',
        entity: { app: 'syllabus', type: 'commitment', title: 'Quiz 1' }, // no id — hub would reject the whole send
        payload: { title: 'Quiz 1', course: 'MTH' },
      },
    ]);
    expect(a.kind === 'send' && a.entity).toBeUndefined();
    expect(a.kind === 'send' && a.payload).toMatchObject({ title: 'Quiz 1' });
  });

  it('rejects non-internal open urls', () => {
    expect(sanitizeOpenUrl('https://evil.example')).toBeUndefined();
    expect(sanitizeOpenUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeOpenUrl('/apps/syllabus/?block=b1')).toBe('/apps/syllabus/?block=b1');
    expect(sanitizeOpenUrl('#/c/MTH')).toBe('#/c/MTH');
  });

  it('caps the action count', () => {
    const many = Array.from({ length: 30 }, () => ({ kind: 'open', url: '#/today' }));
    expect(sanitizeAgentActions(many)).toHaveLength(16);
  });
});

describe('needsConfirm', () => {
  const send = (to: string, action: string, extra: object = {}) =>
    ({ kind: 'send' as const, to, action, ...extra });

  it('honours the model confirm flag', () => {
    expect(needsConfirm(send('boxed', 'task.add', { confirm: true }))).toBe(true);
    expect(needsConfirm(send('boxed', 'task.add'))).toBe(false);
  });

  it('forces confirm on irreversible syllabus intakes', () => {
    expect(needsConfirm(send('syllabus', 'commitment.drop'))).toBe(true);
    expect(needsConfirm(send('syllabus', 'commitment.done'))).toBe(true);
    expect(needsConfirm(send('syllabus', 'block.done'))).toBe(true);
    expect(needsConfirm(send('syllabus', 'block.defer'))).toBe(false);
    expect(needsConfirm(send('syllabus', 'commitment.file'))).toBe(false);
    expect(needsConfirm(send('syllabus', 'commitment.update'))).toBe(false);
    /* deleting a captured task is as irreversible as dropping a commitment */
    expect(needsConfirm(send('boxed', 'task.remove'))).toBe(true);
    expect(needsConfirm(send('boxed', 'task.schedule'))).toBe(false);
    expect(needsConfirm(send('boxed', 'task.promote'))).toBe(false);
  });

  it('gates timer finish but not pause/resume/extend', () => {
    expect(needsConfirm(send('timer', 'timer.control', { payload: { op: 'finish' } }))).toBe(true);
    expect(needsConfirm(send('timer', 'timer.control', { payload: { op: 'pause' } }))).toBe(false);
    expect(needsConfirm(send('timer', 'timer.control', { payload: { op: 'extend', minutes: 10 } }))).toBe(false);
    expect(needsConfirm(send('timer', 'timer.control'))).toBe(true); // unknown op — don't guess
  });

  it('never gates open actions', () => {
    expect(needsConfirm({ kind: 'open', url: '#/today' })).toBe(false);
  });
});

describe('describeAction', () => {
  it('prefers the model label, falls back to verb + place', () => {
    expect(describeAction({ kind: 'send', to: 'boxed', action: 'task.add', label: 'Add essay' })).toBe('Add essay');
    expect(describeAction({ kind: 'send', to: 'boxed', action: 'task.add' })).toBe('add → Daily Board');
    expect(describeAction({ kind: 'open', url: '#/p/timer' })).toBe('Open Timer');
  });
});

describe('executeAgentAction', () => {
  it('routes open actions through onGo', async () => {
    const onGo = vi.fn();
    const out = await executeAgentAction({ kind: 'open', url: '#/p/proof' }, { onGo });
    expect(onGo).toHaveBeenCalledWith('#/p/proof');
    expect(out.status).toBe('done');
  });

  it('refuses external open urls without navigating', async () => {
    const onGo = vi.fn();
    const out = await executeAgentAction({ kind: 'open', url: 'https://evil.example' }, { onGo });
    expect(onGo).not.toHaveBeenCalled();
    expect(out.status).toBe('failed');
  });

  it('sends through the hub and reports the handler toast', async () => {
    const send = vi.fn().mockResolvedValue({
      ok: true, delivered: 'direct', url: '/apps/syllabus/?block=b1', toast: 'Booked — review set',
    });
    (window as any).iterra = { send };
    const out = await executeAgentAction({
      kind: 'send', to: 'syllabus', action: 'block.plan',
      payload: { title: 'review set', course: 'MTH' },
    });
    expect(send).toHaveBeenCalledWith({
      to: 'syllabus', action: 'block.plan', entity: undefined, payload: { title: 'review set', course: 'MTH' },
    });
    expect(out).toMatchObject({ status: 'done', detail: 'Booked — review set', url: '/apps/syllabus/?block=b1' });
  });

  it('marks queued sends and hub failures honestly', async () => {
    (window as any).iterra = { send: vi.fn().mockResolvedValue({ ok: true, delivered: 'queued', url: '/apps/boxed/?intake=i1' }) };
    const queued = await executeAgentAction({ kind: 'send', to: 'boxed', action: 'task.add', payload: { title: 'x' } });
    expect(queued.status).toBe('queued');
    expect(queued.detail).toMatch(/Queued for Daily Board/);

    (window as any).iterra = { send: vi.fn().mockResolvedValue({ ok: false, error: 'unknown place' }) };
    const failed = await executeAgentAction({ kind: 'send', to: 'boxed', action: 'task.add' });
    expect(failed.status).toBe('failed');
    expect(failed.detail).toBe('unknown place');
  });

  it('fails cleanly with no hub', async () => {
    const out = await executeAgentAction({ kind: 'send', to: 'boxed', action: 'task.add' });
    expect(out.status).toBe('failed');
  });
});

describe('agentChat', () => {
  it('returns message + sanitized actions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: 'On it.',
        provider: 'gemini',
        actions: [
          { kind: 'send', to: 'boxed', action: 'task.add', payload: { title: 'Essay' } },
          { kind: 'send', to: 'boxed', action: 'rm.rf' }, // dropped
        ],
      }),
    }));
    const res = await agentChat('add my essay to the board');
    expect(res.message).toBe('On it.');
    expect(res.provider).toBe('gemini');
    expect(res.actions).toHaveLength(1);
    expect(res.actions[0]).toMatchObject({ to: 'boxed', action: 'task.add' });
  });

  it('returns the service error on failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 503, json: async () => ({ error: 'All AI providers are currently unavailable.' }),
    }));
    const res = await agentChat('hi');
    expect(res.error).toMatch(/unavailable/);
    expect(res.actions).toEqual([]);
  });

  it('surfaces unreachable-service errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network failed')));
    const res = await agentChat('hi');
    expect(res.error).toMatch(/isn’t reachable/);
  });
});

describe('lookup actions', () => {
  const rows = [
    /* titles carry no type word — "notes" / "deck" must hit type, place or facts */
    { app: 'ink', type: 'note', id: 'n1', key: 'ink:note:n1', title: 'Photosynthesis', course: 'BIO', url: '/apps/ink/?note=n1', data: { excerpt: 'Light reactions and the Calvin cycle' }, updatedAt: 10 },
    { app: 'flashcards', type: 'deck', id: 'd1', key: 'flashcards:deck:d1', title: 'Cell Biology', course: 'BIO', data: {}, updatedAt: 30 },
    { app: 'flashcards', type: 'deck', id: 'd2', key: 'flashcards:deck:d2', title: 'Organic chemistry', course: 'CHEM', data: {}, updatedAt: 25 },
    { app: 'syllabus', type: 'commitment', id: 'c1', key: 'syllabus:commitment:c1', title: 'Lab report', course: 'BIO', data: { excerpt: 'due Friday', dueAt: '2026-12-30', status: 'open', weight: 20 }, updatedAt: 20 },
    { app: 'syllabus', type: 'commitment', id: 'c2', key: 'syllabus:commitment:c2', title: 'Midterm — inference', course: 'STAT', data: { type: 'exam', status: 'open' }, updatedAt: 15 },
    { app: 'ink', type: 'note', id: 'n2', key: 'ink:note:n2', title: 'Calvin cycle summary', course: 'CHEM', data: { excerpt: 'photosynthesis dark reactions' }, updatedAt: 40 },
  ] as any[];

  it('sanitizes lookups — query required, bad filters dropped, limit clamped', () => {
    const out = sanitizeAgentActions([
      { kind: 'lookup', query: '  photosynthesis notes ', app: 'ink', type: 'NOTE', course: 'BIO', limit: 999 },
      { kind: 'lookup', query: '   ' },
      { kind: 'lookup', query: 'lab', app: 'kitchen' },
      { kind: 'lookup', query: 'lab', type: 'bad type!' },
    ]);
    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({ kind: 'lookup', query: 'photosynthesis notes', app: 'ink', type: 'note', course: 'BIO', limit: 20 });
    expect(out[1]).toMatchObject({ kind: 'lookup', query: 'lab' });
    expect('app' in out[1]).toBe(false);
    expect('type' in out[2]).toBe(false);
  });

  it('never gates a lookup behind confirmation', () => {
    expect(needsConfirm({ kind: 'lookup', query: 'lab' })).toBe(false);
    expect(describeAction({ kind: 'lookup', query: 'photosynthesis' })).toBe('Search “photosynthesis”');
    expect(describeAction({ kind: 'lookup', query: 'photosynthesis', label: 'Find bio notes' })).toBe('Find bio notes');
  });

  it('searches all entities by every term with app/type/course filters and a cap', () => {
    expect(lookupEntities(rows, { query: 'photosynthesis' }).map(e => e.id)).toEqual(['n1', 'n2']);
    expect(lookupEntities(rows, { query: 'photosynthesis', app: 'ink', course: 'BIO' }).map(e => e.id)).toEqual(['n1']);
    expect(lookupEntities(rows, { query: 'lab', type: 'commitment' }).map(e => e.id)).toEqual(['c1']);
    expect(lookupEntities(rows, { query: 'photosynthesis', limit: 1 }).map(e => e.id)).toEqual(['n1']);
    /* filler words drop — a sentence-style query still finds the record */
    expect(lookupEntities(rows, { query: 'show my lab report' }).map(e => e.id)).toEqual(['c1']);
    expect(lookupEntities(rows, { query: 'nothing matches this' })).toEqual([]);
    /* the prompt's keyword examples: plural type words hit type/place even
       when the title carries no type word */
    expect(lookupEntities(rows, { query: 'photosynthesis notes' }).map(e => e.id)).toEqual(['n1', 'n2']);
    expect(lookupEntities(rows, { query: 'organic chemistry deck' }).map(e => e.id)).toEqual(['d2']);
    expect(lookupEntities(rows, { query: 'decks' }).map(e => e.id)).toEqual(['d1', 'd2']);
    /* punctuation drops and scalar data.type joins the haystack */
    expect(lookupEntities(rows, { query: 'Calvin-cycle,' }).map(e => e.id)).toEqual(['n2', 'n1']);
    expect(lookupEntities(rows, { query: 'exam' }).map(e => e.id)).toEqual(['c2']);
  });

  it('executes a lookup against the shell entities and returns rows for the model', async () => {
    const out = await executeAgentAction({ kind: 'lookup', query: 'photosynthesis' }, { entities: rows });
    expect(out.status).toBe('done');
    expect(out.detail).toMatch(/2 matches: Photosynthesis, Calvin cycle summary/);
    expect(out.data).toContain('- [Notes] note: Photosynthesis');
    expect(out.data).toContain('id=n1');
    expect(out.data).toContain('/apps/ink/?note=n1');
    expect(out.data).toContain('Light reactions');
    /* scalar data facts ride lookup rows — a hidden commitment still shows
       its due date, status and weight to the model */
    const lab = await executeAgentAction({ kind: 'lookup', query: 'lab report' }, { entities: rows });
    expect(lab.data).toContain('dueAt=2026-12-30');
    expect(lab.data).toContain('status=open');
    expect(lab.data).toContain('weight=20');
  });

  it('reports a miss honestly and fails cleanly without entities', async () => {
    const miss = await executeAgentAction({ kind: 'lookup', query: 'zzz' }, { entities: rows });
    expect(miss.status).toBe('done');
    expect(miss.detail).toMatch(/No matches/);
    const none = await executeAgentAction({ kind: 'lookup', query: 'lab' });
    expect(none.status).toBe('failed');
  });
});
