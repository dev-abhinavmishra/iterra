import type { RefObject } from 'react';
import {
  Sparkles, ArrowUpRight, Eraser, ListTodo, GraduationCap, Timer as TimerIcon,
  CalendarPlus, FilePlus2, ShieldAlert, Play, SkipForward, PanelRight, PanelRightClose, X, SendHorizonal,
} from 'lucide-react';
import { describeAction, placeLabel } from './agent';
import type { TraceAction } from './ask-trace';
import type { AskView } from './Ask';

/* ── Ask iterra's presentational parts ────────────────────────────────────
   The painted head, the welcome menu, the approval slip, and the composer
   with its foot. Ask.tsx keeps state and turn orchestration; these only
   draw what it hands them. */

/* the empty-state prompt menu — each line is a real answer the terrain
   can give, with its own glyph so the welcome reads as a menu, not a wall */
const SUGGESTIONS = [
  { icon: ListTodo, text: 'Brief my day — what’s due and what should I focus on?' },
  { icon: GraduationCap, text: 'How am I doing in my courses — any grades to worry about?' },
  { icon: TimerIcon, text: 'How much have I actually studied this week?' },
  { icon: CalendarPlus, text: 'Plan a study block for tomorrow afternoon' },
  { icon: FilePlus2, text: 'File my essay as an assignment due Friday' },
];

/* shorten a title for chips, prompts and placeholders without cutting mid-word */
export const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

/* ── header: painted atlas cartouche with live status ─────────────────── */
export function AskHeader({
  docked,
  working,
  statusText,
  tone,
  onToggleDock,
  onClose,
}: {
  docked: boolean;
  working: boolean;
  statusText: string;
  tone: 'live' | 'warn' | 'failed' | 'idle';
  onToggleDock: () => void;
  onClose: () => void;
}) {
  return (
    <header className="ask-head shrink-0">
      <span aria-hidden="true" className="ask-head-stars" />
      <span aria-hidden="true" className="ask-head-contours" />
      <div className="relative flex items-center gap-2.5">
        <span aria-hidden="true" className={`ask-orb ${working ? 'ask-orb--live' : ''}`}>
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="ask-eyebrow">Terrain assistant</div>
          <h2 className="ask-title">Ask iterra</h2>
        </div>
        <button
          type="button"
          onClick={onToggleDock}
          aria-label={docked ? 'Return chat to the popover' : 'Dock chat as a sidebar'}
          title={docked ? 'Back to popover' : 'Dock as sidebar'}
          className="ask-head-btn"
        >
          {docked ? <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" /> : <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Ask iterra"
          className="ask-head-btn"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      {/* aria-live (not role=status) so the working bar stays the region's
          only status landmark while changes are still announced */}
      <div
        className={`ask-status mt-2.5 ${tone === 'idle' ? '' : `ask-status--${tone}`}`}
        aria-live="polite"
        aria-atomic="true"
        title={statusText}
      >
        <span aria-hidden="true" className="ask-status-dot" />
        <span className="min-w-0 truncate">{statusText}</span>
      </div>
    </header>
  );
}

/* ── welcome: seal, serif question, prompt menu ───────────────────────── */
export function AskWelcome({
  view,
  onSend,
}: {
  view?: AskView;
  onSend: (text: string) => void;
}) {
  return (
    <div className="ask-welcome min-h-0 flex-1 overflow-y-auto px-4 pb-2 pt-4">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="ask-seal shrink-0">
          <svg viewBox="0 0 56 56" className="h-full w-full">
            <circle cx="28" cy="28" r="21" className="ask-seal-ring" />
            <ellipse cx="28" cy="28" rx="24" ry="8" transform="rotate(-28 28 28)" className="ask-seal-orbit" />
            <ellipse cx="28" cy="28" rx="24" ry="8" transform="rotate(34 28 28)" className="ask-seal-orbit ask-seal-orbit--soft" />
            <circle cx="47" cy="18" r="2" className="ask-seal-node" />
            <circle cx="9" cy="34" r="1.6" className="ask-seal-node ask-seal-node--soft" />
            <circle cx="28" cy="28" r="9" className="ask-seal-core" />
            <path d="M28 23.4l1.45 3.15 3.15 1.45-3.15 1.45L28 32.6l-1.45-3.15-3.15-1.45 3.15-1.45z" fill="#f6efda" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <div className="ask-eyebrow ask-eyebrow--ink">Start a thread</div>
          <h3 className="ask-welcome-title">What should we <em>get done</em>?</h3>
        </div>
      </div>
      <p className="ask-welcome-sub">
        I read your courses, deadlines, decks, notes and focus log — then I answer, or do the work and show every step.
      </p>
      {view?.object && (
        <button
          type="button"
          onClick={() => onSend(`Tell me about “${view.object!.title}” and what I should do with it next.`)}
          className="ask-prompt ask-prompt--context mt-3"
        >
          <span aria-hidden="true" className="ask-prompt-icon"><Sparkles className="h-3.5 w-3.5" /></span>
          <span className="min-w-0 flex-1">
            <span className="ask-prompt-kicker">Current view{view.place ? ` · ${view.place.label}` : ''}</span>
            <span className="ask-prompt-label">About “{clip(view.object.title, 34)}”</span>
          </span>
          <ArrowUpRight aria-hidden="true" className="ask-prompt-arrow h-3.5 w-3.5 shrink-0" />
        </button>
      )}
      <div className={`ask-prompts ${view?.object ? 'mt-1.5' : 'mt-3'}`}>
        {SUGGESTIONS.map(({ icon: Icon, text }) => (
          <button
            key={text}
            type="button"
            onClick={() => onSend(text)}
            className="ask-prompt"
          >
            <span aria-hidden="true" className="ask-prompt-icon"><Icon className="h-3.5 w-3.5" /></span>
            <span className="ask-prompt-label min-w-0 flex-1">{text}</span>
            <ArrowUpRight aria-hidden="true" className="ask-prompt-arrow h-3.5 w-3.5 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── one action receipt (approve/skip slip) ───────────────────────────── */
export function ActionCard({
  run,
  onApprove,
  onSkip,
}: {
  run: TraceAction;
  onApprove: () => void;
  onSkip: () => void;
}) {
  const { action } = run;
  const title = describeAction(action);
  const preview = action.kind === 'send' && action.payload
    ? JSON.stringify(action.payload).slice(0, 140)
    : undefined;
  return (
    <div className="ask-approve">
      <div className="flex items-start gap-2.5">
        <span aria-hidden="true" className="ask-approve-icon">
          <ShieldAlert className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="ask-approve-eyebrow">Needs your approval</div>
          <div className="ask-approve-title">{title}</div>
          <div className="ask-approve-sub">
            {action.kind === 'send' ? `→ ${placeLabel(action.to)}` : action.kind === 'open' ? action.url : `search: ${action.query}`}
            {preview ? ` · ${preview}` : ''}
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5">
        <button type="button" onClick={onSkip} className="ask-skip">
          <SkipForward className="h-3 w-3" aria-hidden="true" /> Skip
        </button>
        <button type="button" onClick={onApprove} className="ask-run">
          <Play className="h-3 w-3" aria-hidden="true" /> Run
        </button>
      </div>
    </div>
  );
}

/* ── composer pill + foot hint / clear ────────────────────────────────── */
export function AskComposer({
  input,
  onInput,
  inputRef,
  busy,
  placeholder,
  showClear,
  onSend,
  onClear,
}: {
  input: string;
  onInput: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  busy: boolean;
  placeholder: string;
  showClear: boolean;
  onSend: () => void;
  onClear: () => void;
}) {
  return (
    <>
      <form
        className="px-3.5"
        onSubmit={e => { e.preventDefault(); onSend(); }}
      >
        <div className="ask-composer">
          <Sparkles className="ask-composer-glyph h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={input}
            onChange={e => onInput(e.target.value)}
            placeholder={placeholder}
            aria-label="Ask iterra a question"
            className="ask-input"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="ask-send"
          >
            <SendHorizonal className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </form>
      <div className="ask-foot flex items-center justify-between gap-2 px-4 pb-2.5 pt-1.5">
        <span className="ask-foot-hint">Enter ↵ to send · private to this tab</span>
        {showClear && (
          <button type="button" onClick={onClear} className="ask-clear">
            <Eraser className="h-3 w-3" aria-hidden="true" /> Clear chat
          </button>
        )}
      </div>
    </>
  );
}
