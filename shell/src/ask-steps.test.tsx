// @vitest-environment jsdom
// Regression pin — every Ask turn keeps a condensed step trace in a
// dropdown: open while the turn runs, folded to a one-line summary when it
// ends, expandable again, kept honest on failures, and never hiding an
// approval card.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AskIterra } from './Ask';
import { formatStepDuration, summarizeTrace } from './ask-trace';
import { openAsk } from './ask-bridge';

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let fetchMock: ReturnType<typeof vi.fn>;

const flush = async () => {
  for (let i = 0; i < 12; i++) {
    await act(async () => { await Promise.resolve(); });
  }
};

const jsonRes = (body: unknown) => ({ ok: true, json: async () => body });
const stepButtons = () => Array.from(host.querySelectorAll('[role="log"] button[aria-expanded]')) as HTMLButtonElement[];
const buttonWithText = (text: string) =>
  Array.from(host.querySelectorAll('button')).find((b) => (b.textContent || '').includes(text)) as HTMLButtonElement | undefined;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  sessionStorage.clear();
  Element.prototype.scrollTo = () => {};
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  sessionStorage.clear();
  delete (window as any).iterra;
  vi.unstubAllGlobals();
});

const render = (entities: any[] = [], onGo?: (url: string) => void) => act(() => {
  root.render(<AskIterra entities={entities} indexes={{}} shared={{}} onGo={onGo} />);
});

/* unmount and mount again with the same sessionStorage — a page reload */
const reload = async () => {
  act(() => root.unmount());
  sessionStorage.setItem('iterra:ask-open', '1');
  root = createRoot(host);
  await render();
  await flush();
};

describe('Ask step trace', () => {
  it('opens live while the turn runs and folds to a one-line summary when it ends', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    fetchMock
      .mockResolvedValueOnce(jsonRes({
        message: 'Let me check.',
        provider: 'Gemini',
        actions: [{ kind: 'lookup', query: 'Gatsby' }],
      }))
      .mockImplementationOnce(async () => {
        await gate;
        return jsonRes({ message: 'Found it.', provider: 'Gemini', actions: [] });
      });
    await render([{ app: 'timer', type: 'session', id: 's1', title: 'reading — Gatsby', updatedAt: 1 }]);
    await act(async () => { openAsk('find my gatsby work'); });
    await flush();

    /* follow-up call in flight: the newest message is open, the finished
       first message is folded */
    let buttons = stepButtons();
    expect(buttons).toHaveLength(2);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 3 steps/);
    expect(buttons[1].getAttribute('aria-expanded')).toBe('true');
    expect(buttons[1].textContent).toMatch(/Working · 1 step/);
    expect(host.textContent).toContain('Sending results back to the AI');
    expect(host.textContent).not.toContain('Read your workspace');

    await act(async () => { release(); await gate; });
    await flush();

    /* turn finished: both folded, the receipt lives inside the dropdown */
    buttons = stepButtons();
    expect(buttons).toHaveLength(2);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[1].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 3 steps/);
    expect(buttons[1].textContent).toMatch(/Worked for .* · Gemini · 1 step/);
    expect(host.textContent).not.toContain('Read your workspace');
    expect(host.textContent).not.toContain('1 match');

    expect(buttons[0].getAttribute('aria-controls')).toBeNull();
    await act(async () => { buttons[0].click(); });
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    expect(buttons[0].getAttribute('aria-controls')).toBe(host.querySelector('ol[aria-label="Steps"]')?.id);
    expect(host.textContent).toContain('Read your workspace');
    expect(host.textContent).toContain('Asked Gemini');
    expect(host.textContent).toContain('Search “Gatsby”');
    expect(host.textContent).toContain('1 match: reading — Gatsby');

    await act(async () => { buttons[1].click(); });
    expect(host.textContent).toContain('Asked Gemini again');
    expect(host.textContent).toContain('answered');
  });

  it('records a failed AI call in the steps and lets Try again replace it', async () => {
    fetchMock
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ error: 'All AI providers are currently unavailable.' }) })
      .mockResolvedValueOnce(jsonRes({ message: 'Recovered.', provider: 'Gemini', actions: [] }));
    await render();
    await act(async () => { openAsk('hello'); });
    await flush();

    let buttons = stepButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Stopped for .* · 2 steps/);
    expect(host.textContent).toContain('All AI providers are currently unavailable.');
    expect(host.textContent).not.toContain('AI call failed');

    await act(async () => { buttons[0].click(); });
    expect(host.textContent).toContain('Read your workspace');
    expect(host.textContent).toContain('AI call failed');

    const retry = buttonWithText('Try again');
    expect(retry).toBeTruthy();
    await act(async () => { retry!.click(); });
    await flush();

    buttons = stepButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 2 steps/);
    expect(host.textContent).not.toContain('AI call failed');
  });

  it('keeps approve/skip cards visible outside the folded steps', async () => {
    fetchMock.mockResolvedValueOnce(jsonRes({
      message: 'I can mark that done.',
      provider: 'Gemini',
      actions: [{
        kind: 'send', to: 'syllabus', action: 'commitment.done',
        payload: { commitmentId: 'c1' }, label: 'Mark essay done',
      }],
    }));
    await render();
    await act(async () => { openAsk('mark my essay done'); });
    await flush();

    const buttons = stepButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 3 steps/);
    expect(host.textContent).toContain('Mark essay done');
    expect(buttonWithText('Run')).toBeTruthy();
    expect(buttonWithText('Skip')).toBeTruthy();
  });

  it('keeps the steps after a reload, folded until opened', async () => {
    fetchMock.mockResolvedValueOnce(jsonRes({ message: 'Hi.', provider: 'Gemini', actions: [] }));
    await render();
    await act(async () => { openAsk('hello'); });
    await flush();

    const stored = JSON.parse(sessionStorage.getItem('iterra.v1.ask.messages') || '[]');
    const assistant = stored.find((m: any) => m.role === 'assistant');
    expect(assistant?.steps?.map((s: any) => s.label)).toEqual(['Read your workspace', 'Asked Gemini']);

    await reload();

    const buttons = stepButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 2 steps/);
    await act(async () => { buttons[0].click(); });
    expect(host.textContent).toContain('Read your workspace');
    expect(host.textContent).toContain('Asked Gemini');
  });

  it('keeps a turn cut off by a reload as interrupted steps with Try again', async () => {
    fetchMock.mockImplementationOnce(() => new Promise(() => {}));
    await render();
    await act(async () => { openAsk('what is up'); });
    await flush();

    const stored = JSON.parse(sessionStorage.getItem('iterra.v1.ask.messages') || '[]');
    expect(stored).toHaveLength(2);
    expect(stored[1].pending).toBe(true);
    expect(stored[1].steps.map((s: any) => `${s.label}:${s.status}`))
      .toEqual(['Read your workspace:done', 'Asking the AI:running']);

    fetchMock.mockResolvedValueOnce(jsonRes({ message: 'Recovered.', provider: 'Gemini', actions: [] }));
    await reload();

    let buttons = stepButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[0].textContent).toMatch(/Stopped · 2 steps/);
    expect(host.textContent).toContain('Interrupted — the page reloaded before the AI replied. Open the steps to see what ran.');
    expect(host.textContent).not.toContain('Asking the AI');
    await act(async () => { buttons[0].click(); });
    expect(host.textContent).toContain('Asking the AI');
    expect(host.textContent).toContain('Interrupted — the page reloaded before this step finished.');

    const retry = buttonWithText('Try again');
    expect(retry).toBeTruthy();
    await act(async () => { retry!.click(); });
    await flush();

    buttons = stepButtons();
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 2 steps/);
    expect(host.textContent).toContain('Recovered.');
    expect(host.textContent).not.toContain('Interrupted');
  });

  it('keeps a failed follow-up call as its own message with a failed step', async () => {
    const onGo = vi.fn();
    fetchMock
      .mockResolvedValueOnce(jsonRes({
        message: 'Opening Today.',
        provider: 'Gemini',
        actions: [{ kind: 'open', url: '#/today', label: 'Open Today' }],
      }))
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ error: 'All AI providers are currently unavailable.' }) });
    await render([], onGo);
    await act(async () => { openAsk('open today'); });
    await flush();

    const buttons = stepButtons();
    expect(buttons).toHaveLength(2);
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 3 steps/);
    expect(buttons[1].textContent).toMatch(/Stopped for .* · 1 step/);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[1].getAttribute('aria-expanded')).toBe('false');
    expect(host.textContent).toContain('The second AI call failed. There is no written summary — open the steps in the earlier message to see what ran.');
    await act(async () => { buttons[1].click(); });
    expect(host.textContent).toContain('Second AI call failed');

    /* the receipt's open pill lives in the trace and navigates through onGo */
    await act(async () => { buttons[0].click(); });
    const openBtn = Array.from(host.querySelectorAll<HTMLButtonElement>('ol[aria-label="Steps"] button')).find(b => (b.textContent || '').includes('open ↗'));
    expect(openBtn).toBeTruthy();
    await act(async () => { openBtn!.click(); });
    expect(onGo).toHaveBeenCalledWith('#/today');
  });

  it('lights the working bar and opens the steps while an approved action runs', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    (window as any).iterra = {
      send: async () => {
        await gate;
        return { ok: true, delivered: 'direct', toast: 'Stamped done', url: '/#/p/syllabus' };
      },
    };
    fetchMock.mockResolvedValueOnce(jsonRes({
      message: 'I can mark that done.',
      provider: 'Gemini',
      actions: [{
        kind: 'send', to: 'syllabus', action: 'commitment.done',
        payload: { commitmentId: 'c1' }, label: 'Mark essay done',
      }],
    }));
    await render();
    await act(async () => { openAsk('mark my essay done'); });
    await flush();

    const runBtn = buttonWithText('Run');
    expect(runBtn).toBeTruthy();
    await act(async () => { runBtn!.click(); });
    await flush();

    let buttons = stepButtons();
    expect(buttons[0].textContent).toMatch(/Working · 3 steps/);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    const bar = host.querySelector('section [role="status"]');
    expect(bar?.textContent).toContain('Iterra is working');
    expect(bar?.textContent).toContain('Mark essay done');
    expect(host.textContent).toContain('Running…');

    await act(async () => { release(); await gate; });
    await flush();

    buttons = stepButtons();
    expect(buttons[0].textContent).toMatch(/Worked for .* · Gemini · 3 steps/);
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('section [role="status"]')).toBeNull();
    await act(async () => { buttons[0].click(); });
    expect(host.textContent).toContain('Stamped done');
  });
});

describe('step helpers', () => {
  it('formats short durations and sums trace totals', () => {
    expect(formatStepDuration(0)).toBe('0.1s');
    expect(formatStepDuration(6200)).toBe('6.2s');
    expect(formatStepDuration(12345)).toBe('12s');
    expect(summarizeTrace(
      [{ status: 'done', ms: 6200 }, { status: 'failed', ms: 300 }],
      [{ status: 'skipped' }],
    )).toEqual({ ms: 6500, count: 3, failed: true, running: false, timed: true });
    expect(summarizeTrace([{ status: 'running' }], [{ status: 'running', ms: 250 }]))
      .toEqual({ ms: 250, count: 2, failed: false, running: true, timed: true });
    expect(summarizeTrace([{ status: 'done' }], [{ status: 'skipped' }]))
      .toEqual({ ms: 0, count: 2, failed: false, running: false, timed: false });
  });
});
