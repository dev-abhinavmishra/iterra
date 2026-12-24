// @vitest-environment jsdom
// Regression pin — a prompt handed to Ask (openAsk / iterra.ask / palette /
// Today brief / details panel) must always send exactly once, whether the
// card is closed, already open, or mid-turn.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AskIterra } from './Ask';
import { ASK_PROMPT_KEY, openAsk } from './ask-bridge';

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let fetchMock: ReturnType<typeof vi.fn>;

const flush = async () => {
  for (let i = 0; i < 8; i++) {
    await act(async () => { await Promise.resolve(); });
  }
};

const sentPrompts = () => fetchMock.mock.calls.map((call) => {
  try {
    return JSON.parse(String((call[1] as RequestInit).body)).userMessage as string;
  } catch {
    return '';
  }
});

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  sessionStorage.clear();
  Element.prototype.scrollTo = () => {};
  fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ message: 'Noted.', actions: [], suggestions: [] }),
  });
  vi.stubGlobal('fetch', fetchMock);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

const render = () => act(() => {
  root.render(<AskIterra entities={[]} indexes={{}} shared={{}} />);
});

describe('Ask prompt handoff', () => {
  it('sends a prompt when closed, again while open, and again after reopening', async () => {
    await render();
    await act(async () => { openAsk('first prompt'); });
    await flush();
    expect(sentPrompts()).toEqual(['first prompt']);
    expect(sessionStorage.getItem(ASK_PROMPT_KEY)).toBeNull();

    await act(async () => { openAsk('second prompt'); });
    await flush();
    expect(sentPrompts()).toEqual(['first prompt', 'second prompt']);

    const close = host.querySelector('button[aria-label="Close Ask iterra"]') as HTMLButtonElement | null;
    expect(close).toBeTruthy();
    await act(async () => { close!.click(); });
    await act(async () => { openAsk('third prompt'); });
    await flush();
    expect(sentPrompts()).toEqual(['first prompt', 'second prompt', 'third prompt']);
  });

  it('queues a prompt that arrives mid-turn and sends it when the turn ends', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    fetchMock.mockImplementationOnce(async () => {
      await gate;
      return { ok: true, json: async () => ({ message: 'First done.', actions: [] }) };
    });
    await render();
    await act(async () => { openAsk('slow prompt'); });
    await flush();
    expect(sentPrompts()).toEqual(['slow prompt']);

    await act(async () => { openAsk('queued prompt'); });
    await flush();
    expect(sentPrompts()).toEqual(['slow prompt']);
    expect(sessionStorage.getItem(ASK_PROMPT_KEY)).toBe('queued prompt');

    await act(async () => { release(); await gate; });
    await flush();
    expect(sentPrompts()).toEqual(['slow prompt', 'queued prompt']);
    expect(sessionStorage.getItem(ASK_PROMPT_KEY)).toBeNull();
  });
});
