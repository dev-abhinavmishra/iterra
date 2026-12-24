import { afterEach, describe, expect, it, vi } from 'vitest';
import { aiChat, runAiAction } from './ai';

afterEach(() => vi.unstubAllGlobals());

describe('AI connection failures', () => {
  it('returns a helpful error when the service cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Network failed')));
    const action = await runAiAction('summarize', 'A passage');
    const chat = await aiChat('Help me study');
    expect(action.error).toMatch(/isn’t reachable/);
    expect(chat.error).toMatch(/isn’t reachable/);
  });

  it('surfaces a timeout as a slow-provider message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('signal timed out', 'TimeoutError')));
    const action = await runAiAction('summarize', 'A passage');
    const chat = await aiChat('Help me study');
    expect(action.error).toMatch(/took too long/);
    expect(chat.error).toMatch(/took too long/);
  });
});
