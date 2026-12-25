import { describe, expect, it } from 'vitest';
import { extractAgentJson, sanitizeActions, sanitizeSuggestions } from './agent';

describe('extractAgentJson', () => {
  it('parses a bare JSON object', () => {
    const out = extractAgentJson('{"message":"On it.","actions":[]}');
    expect(out?.message).toBe('On it.');
  });

  it('finds JSON inside prose and code fences', () => {
    const fenced = extractAgentJson('Here you go:\n```json\n{"message":"Done","actions":[{"kind":"open","url":"#/today"}]}\n```');
    expect(fenced?.message).toBe('Done');
    const prose = extractAgentJson('Sure! {"message":"Hi","actions":[]} — anything else?');
    expect(prose?.message).toBe('Hi');
  });

  it('returns null on plain prose', () => {
    expect(extractAgentJson('Just a normal chat answer.')).toBeNull();
  });
});

describe('sanitizeActions', () => {
  it('keeps in-catalogue sends and internal opens', () => {
    const out = sanitizeActions([
      { kind: 'send', to: 'syllabus', action: 'commitment.file', payload: { title: 'Essay', course: 'MTH' }, label: 'File essay', confirm: true },
      { kind: 'open', url: '/apps/timer/', label: 'Open timer' },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ kind: 'send', to: 'syllabus', action: 'commitment.file', confirm: true });
    expect(out[1]).toMatchObject({ kind: 'open', url: '/apps/timer/' });
  });

  it('drops hallucinated verbs, wrong-place intakes, and external urls', () => {
    const out = sanitizeActions([
      { kind: 'send', to: 'syllabus', action: 'grade.boost' },
      { kind: 'send', to: 'timer', action: 'block.plan' },
      { kind: 'send', to: 'boxed', action: 'task.add' }, // valid — survives
      { kind: 'open', url: 'https://evil.example/x' },
      { kind: 'open', url: 'javascript:alert(1)' },
      { kind: 'open', url: '#/p/proof' }, // valid — survives
      'not-an-object',
      null,
    ]);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ to: 'boxed', action: 'task.add' });
    expect(out[1]).toMatchObject({ kind: 'open', url: '#/p/proof' });
  });

  it('strips forged entity keys and caps payload size', () => {
    const [a] = sanitizeActions([
      {
        kind: 'send', to: 'boxed', action: 'task.add',
        entity: { app: 'boxed', type: 'task', id: 't1', key: 'boxed:task:forged', title: 'Read ch.4' },
        payload: { title: 'x'.repeat(20000) },
      },
    ]);
    expect(a.entity).toMatchObject({ id: 't1', title: 'Read ch.4' });
    expect('key' in (a.entity as object)).toBe(false);
    expect(a.payload).toBeUndefined();
  });

  it('drops id-less entities (the hub would reject the whole send)', () => {
    const [a] = sanitizeActions([
      {
        kind: 'send', to: 'syllabus', action: 'commitment.file',
        entity: { app: 'syllabus', type: 'commitment', title: 'Quiz 1' },
        payload: { title: 'Quiz 1', course: 'MTH' },
      },
    ]);
    expect(a.entity).toBeUndefined();
    expect(a.payload).toMatchObject({ title: 'Quiz 1' });
  });

  it('accepts the newer lifecycle and board verbs', () => {
    const out = sanitizeActions([
      { kind: 'send', to: 'syllabus', action: 'commitment.update', payload: { commitmentId: 'k1', due: '2026-10-30' } },
      { kind: 'send', to: 'boxed', action: 'task.schedule', payload: { title: 'essay', start: '16:00', minutes: 45 } },
      { kind: 'send', to: 'boxed', action: 'task.remove', payload: { taskId: 't1' } },
      { kind: 'send', to: 'boxed', action: 'task.promote', payload: { title: 'x', zone: 'top' } },
    ]);
    expect(out.map(a => `${a.to}:${a.action}`)).toEqual([
      'syllabus:commitment.update', 'boxed:task.schedule', 'boxed:task.remove', 'boxed:task.promote',
    ]);
  });

  it('accepts timer.log', () => {
    const out = sanitizeActions([
      { kind: 'send', to: 'timer', action: 'timer.log', payload: { minutes: 45, label: 'Read' } },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ to: 'timer', action: 'timer.log' });
  });

  it('caps the batch at 16 actions', () => {
    const many = Array.from({ length: 40 }, () => ({ kind: 'open', url: '#/today' }));
    expect(sanitizeActions(many)).toHaveLength(16);
  });

  it('sanitizes lookups — query required, unknown filters dropped, limit clamped', () => {
    const out = sanitizeActions([
      { kind: 'lookup', query: '  photosynthesis notes  ', app: 'ink', type: 'NOTE', course: 'BIO', limit: 500, label: 'Search notes' },
      { kind: 'lookup', query: '   ', app: 'ink' },
      { kind: 'lookup', query: 'old lab', app: 'nowhere', limit: 0 },
      { kind: 'lookup', query: 'exam', type: 'not a type!' },
    ]);
    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({ kind: 'lookup', query: 'photosynthesis notes', app: 'ink', type: 'note', course: 'BIO', limit: 20, label: 'Search notes' });
    expect(out[1]).toMatchObject({ kind: 'lookup', query: 'old lab', limit: 1 });
    expect('app' in out[1]).toBe(false);
    expect('type' in out[2]).toBe(false);
  });
});

describe('sanitizeSuggestions', () => {
  it('keeps short strings, caps at 4, flattens whitespace', () => {
    const out = sanitizeSuggestions([
      'Plan a review block for Friday',
      '  What\nelse is due?  ',
      'x'.repeat(200),
      '',
      42,
      'a', 'b', 'c', 'd', 'e',
    ]);
    expect(out).toHaveLength(4);
    expect(out[0]).toBe('Plan a review block for Friday');
    expect(out[1]).toBe('What else is due?');
    expect(out[2]).toHaveLength(90);
  });

  it('returns [] for non-arrays', () => {
    expect(sanitizeSuggestions('nope')).toEqual([]);
    expect(sanitizeSuggestions(undefined)).toEqual([]);
  });
});
