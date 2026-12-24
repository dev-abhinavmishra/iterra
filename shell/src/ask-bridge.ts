/* One entry point for "open Ask iterra, optionally with a prompt" — apps,
   the palette, the morning card and the details panel all hand off through
   the same sessionStorage keys the shell-level Ask card consumes, so a
   prompt sent before it mounts still fires once it opens. The hub's
   `iterra.ask(prompt)` mirrors this for embedded apps. */

export const ASK_OPEN_KEY = 'iterra:ask-open';
export const ASK_PROMPT_KEY = 'iterra:ask-prompt';

export function openAsk(prompt?: string): void {
  try {
    const p = typeof prompt === 'string' ? prompt.trim() : '';
    if (p) sessionStorage.setItem(ASK_PROMPT_KEY, p);
    sessionStorage.setItem(ASK_OPEN_KEY, '1');
  } catch { /* storage unavailable — the event still opens the card */ }
  try {
    window.dispatchEvent(new CustomEvent('iterra:ask-open'));
  } catch { /* no window */ }
}
