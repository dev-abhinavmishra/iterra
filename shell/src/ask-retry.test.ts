// @vitest-environment jsdom
// Regression pin — retrying a failed Ask turn must drop the failed user
// bubble and its error reply so the question appears once, in the chat and
// in the history sent to the model.
import { describe, expect, it } from 'vitest';
import { withoutFailedTurn } from './Ask';

type M = { id: string; role: 'user' | 'assistant'; text: string; retry?: string };
const ask = (text: string, id = `q-${text}`): M => ({ id, role: 'user', text });
const err = (retry: string, id = 'e1'): M => ({ id, role: 'assistant', text: 'Service unavailable', retry });

describe('withoutFailedTurn', () => {
  it('drops the failed error reply and the user bubble before it', () => {
    const before: M[] = [
      ask('hi'),
      { id: 'a0', role: 'assistant', text: 'Hello!' },
      ask('find my notes'),
      err('find my notes'),
    ];
    const after = withoutFailedTurn(before, 'e1');
    expect(after.map(m => m.text)).toEqual(['hi', 'Hello!']);
    expect(after.some(m => m.text === 'find my notes')).toBe(false);
  });

  it('re-adds the retried question exactly once, even after a second failure', () => {
    const failedOnce = withoutFailedTurn<M>(
      [ask('hi'), { id: 'a0', role: 'assistant', text: 'Hello!' }, ask('q'), err('q')],
      'e1',
    );
    const retried: M[] = [
      ...failedOnce,
      ask('q', 'q2'),
      { id: 'e2', role: 'assistant', text: 'Still down', retry: 'q' },
    ];
    expect(retried.filter(m => m.role === 'user' && m.text === 'q')).toHaveLength(1);
    const failedAgain = withoutFailedTurn(retried, 'e2');
    expect(failedAgain.filter(m => m.role === 'user' && m.text === 'q')).toHaveLength(0);
    expect(failedAgain.map(m => m.id)).toEqual(['q-hi', 'a0']);
  });

  it('leaves the list untouched for an unknown id or a user row', () => {
    const list: M[] = [ask('hi'), { id: 'a0', role: 'assistant', text: 'Hello!' }];
    expect(withoutFailedTurn(list, 'nope')).toBe(list);
    expect(withoutFailedTurn(list, 'q-hi')).toBe(list);
  });

  it('drops only the error reply when no user bubble precedes it', () => {
    expect(withoutFailedTurn([err('q', 'e9')], 'e9')).toEqual([]);
  });
});
