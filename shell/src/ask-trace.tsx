import { AlertTriangle, Check, ChevronDown, Clock, ListChecks, Loader2, Play, SkipForward, X } from 'lucide-react';
import { describeAction, type ActionStatus, type AgentAction } from './agent';

/* ── Ask iterra step trace ────────────────────────────────────────────────
   The condensed, transparent work log above each assistant reply: the
   workspace read, each AI call, and each action, folded to a one-line
   summary and expandable as a dropdown. Everything trace-related lives
   here so Ask.tsx only runs turns and renders replies. */

/* One condensed step. Only the steps the client runs itself (workspace
   read + AI calls) are stored on the message; action steps are derived
   from the message's `actions`, so their status can never drift. */
export interface AskStep {
  id: string;
  kind?: 'context' | 'ask' | 'report';
  label: string;
  detail?: string;
  status: ActionStatus;
  ms?: number;
}

/* One row as drawn in the dropdown */
export interface TraceStep {
  id: string;
  label: string;
  detail?: string;
  status: ActionStatus;
  url?: string;
  ms?: number;
  /** rotating status line shown in place of `label` while an AI call runs */
  spinningLabel?: string;
}

export interface TraceSummary {
  /** summed step time in ms */
  ms: number;
  count: number;
  failed: boolean;
  running: boolean;
  /** false for legacy/hydrated traces with no recorded time */
  timed: boolean;
}

/* An action receipt as the trace reads it */
export interface TraceAction {
  id: string;
  action: AgentAction;
  status: ActionStatus;
  detail?: string;
  url?: string;
  ms?: number;
}

/* The message fields the trace reads — kept minimal so this file never
   depends on Ask.tsx */
interface TraceSource {
  steps?: AskStep[];
  actions?: TraceAction[];
}

/* 6.2s / 12s — short, human durations for step rows and the steps header */
export function formatStepDuration(ms: number): string {
  const v = Math.max(0, Number.isFinite(ms) ? ms : 0);
  if (v < 10_000) {
    const tenths = Math.max(1, Math.round(v / 100));
    return `${(tenths / 10).toFixed(1)}s`;
  }
  return `${Math.round(v / 1000)}s`;
}

/* Totals for the steps header: summed step time, step count, and whether
   anything is still running or failed (drives Working / Worked / Stopped) */
export function summarizeTrace(
  steps: { status: ActionStatus; ms?: number }[],
  actions: { status: ActionStatus; ms?: number }[],
): TraceSummary {
  let ms = 0;
  let failed = false;
  let running = false;
  let timed = false;
  for (const s of [...steps, ...actions]) {
    if (typeof s.ms === 'number' && Number.isFinite(s.ms)) { ms += s.ms; timed = true; }
    if (s.status === 'failed') failed = true;
    if (s.status === 'running') running = true;
  }
  return { ms, count: steps.length + actions.length, failed, running, timed };
}

/* The trace shown in one message's dropdown: stored steps first, then the
   message's action receipts with status-aware fallback details */
export function buildTrace(m: TraceSource, think: string): TraceStep[] {
  const out: TraceStep[] = [];
  for (const s of m.steps || []) {
    out.push({
      ...s,
      spinningLabel: s.kind === 'ask' && s.status === 'running' ? think : undefined,
    });
  }
  for (const r of m.actions || []) {
    const fallback = r.status === 'running' ? 'Running…'
      : r.status === 'awaiting' ? 'Waiting for your approval'
      : r.status === 'queued' ? 'Queued'
      : r.status === 'skipped' ? 'Skipped'
      : undefined;
    const detail = r.detail ?? fallback;
    const timed = typeof r.ms === 'number' && (r.status === 'done' || r.status === 'failed');
    out.push({
      id: r.id,
      label: describeAction(r.action),
      detail: timed ? [formatStepDuration(r.ms!), detail].filter(Boolean).join(' · ') : detail,
      status: r.status,
      url: r.url,
      ms: r.ms,
    });
  }
  return out;
}

/* The one-line header text: Working · N steps, or
   Worked for 6.2s · Gemini · 3 steps (Stopped for… when a step failed) */
function traceSummaryText(sum: TraceSummary, inFlight: boolean, provider?: string): string {
  const stepCount = `${sum.count} step${sum.count === 1 ? '' : 's'}`;
  if (inFlight) return `Working · ${stepCount}`;
  return `${sum.failed ? 'Stopped' : 'Worked'}${sum.timed ? ` for ${formatStepDuration(sum.ms)}` : ''}${provider ? ` · ${provider}` : ''} · ${stepCount}`;
}

function StepGlyph({ status }: { status: ActionStatus }) {
  if (status === 'running') return <Loader2 className="h-2.5 w-2.5 animate-spin text-[var(--color-accent)]" aria-hidden="true" />;
  if (status === 'done') return <Check className="h-2.5 w-2.5 text-[var(--color-accent)]" aria-hidden="true" />;
  if (status === 'failed') return <X className="h-2.5 w-2.5 text-[var(--color-bad)]" aria-hidden="true" />;
  if (status === 'queued') return <Clock className="h-2.5 w-2.5 text-[var(--color-mute)]" aria-hidden="true" />;
  if (status === 'awaiting') return <Play className="h-2.5 w-2.5 text-[var(--color-warn)]" aria-hidden="true" />;
  return <SkipForward className="h-2.5 w-2.5 text-[var(--color-faint)]" aria-hidden="true" />;
}

/* One row on the timeline: a status badge on the rail, then the condensed
   line — label, detail, and an open link for receipts that can navigate */
function StepRow({ step, index, last, onGo }: {
  step: TraceStep;
  index: number;
  last: boolean;
  onGo?: (url: string) => void;
}) {
  const live = step.status === 'running';
  const labelTone = step.status === 'failed' ? 'text-[var(--color-bad)]'
    : step.status === 'done' || step.status === 'awaiting' ? 'text-[var(--color-ink)]'
    : 'text-[var(--color-mute)]';
  const detailTone = step.status === 'awaiting' ? 'text-[var(--color-warn)]'
    : step.status === 'failed' ? 'text-[var(--color-bad)]'
    : 'text-[var(--color-mute)]';
  const badgeTone = live
    ? 'ask-step-badge--live border-[var(--color-accent)]/50 bg-[var(--color-accent-soft)]'
    : step.status === 'failed' ? 'border-[var(--color-bad)]/45 bg-[var(--color-bad-soft)]'
    : step.status === 'awaiting' ? 'border-[var(--color-warn)]/45 bg-[var(--color-warn-soft)]'
    : step.status === 'queued' ? 'border-[var(--color-line-2)] bg-[var(--color-sheet)]'
    : step.status === 'done' ? 'border-[var(--color-accent)]/30 bg-[var(--color-sheet)]'
    : 'border-dashed border-[var(--color-line)] bg-transparent';
  return (
    <li
      className={`ask-step relative flex items-start gap-2 rounded-[6px] px-1 py-[5px] text-[11px] leading-snug ${live ? 'ask-step-row--live' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
    >
      <span className="relative flex w-4 shrink-0 justify-center self-stretch">
        {/* keyed by status — each transition pops the glyph in fresh */}
        <span key={step.status} className={`ask-step-badge anim-pop relative z-10 mt-[1px] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${badgeTone}`}>
          <StepGlyph status={step.status} />
        </span>
        {!last && (
          <span aria-hidden="true" className="absolute bottom-[-6px] left-1/2 top-[20px] w-px -translate-x-1/2 bg-gradient-to-b from-[var(--color-line-2)] to-[var(--color-line)]" />
        )}
      </span>
      <span className="min-w-0 flex-1 break-words">
        {step.spinningLabel
          ? <span className={`ask-think font-medium ${labelTone}`}>{step.spinningLabel}</span>
          : <span className={`font-medium ${labelTone}`}>{step.label}</span>}
        {step.detail && <span className={detailTone}> — {step.detail}</span>}
        {step.status === 'done' && step.url && onGo && (
          <>
            {' '}
            <button
              type="button"
              onClick={() => onGo(step.url!)}
              className="ml-0.5 inline-flex cursor-pointer items-center rounded-full border border-[var(--color-accent)]/35 bg-[var(--color-accent-soft)]/55 px-1.5 py-px align-baseline text-[10px] font-medium text-[var(--color-accent)] transition-colors hover:border-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
            >
              open ↗
            </button>
          </>
        )}
      </span>
    </li>
  );
}

/* The whole per-message dropdown: a header pill with a status underline
   (a determinate progress fill while working, a full accent/bad line once
   settled), live sheen and glow while working, and the timeline card below */
export function StepTrace({
  trace,
  sum,
  inFlight,
  expanded,
  listId,
  provider,
  onToggle,
  onGo,
}: {
  trace: TraceStep[];
  sum: TraceSummary;
  inFlight: boolean;
  expanded: boolean;
  listId: string;
  provider?: string;
  onToggle: () => void;
  onGo?: (url: string) => void;
}) {
  const summaryText = traceSummaryText(sum, inFlight, provider);
  const finished = trace.filter(s => s.status === 'done' || s.status === 'failed' || s.status === 'skipped').length;
  const pct = Math.max(8, Math.round((finished / Math.max(1, trace.length)) * 100));
  return (
    <div className="mb-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        className={`ask-trace-head group relative flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-[8px] border border-[var(--color-line)] px-2 py-1.5 text-left ${inFlight ? 'ask-trace-head--live' : sum.failed ? 'ask-trace-head--failed' : ''}`}
      >
        {inFlight && <span aria-hidden="true" className="ask-sheen pointer-events-none absolute inset-0" />}
        <span
          className={`relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
            inFlight
              ? 'ask-step-badge--live border-[var(--color-accent)]/45 bg-[var(--color-accent-soft)]'
              : sum.failed
                ? 'border-[var(--color-bad)]/40 bg-[var(--color-bad-soft)]'
                : 'border-[var(--color-line)] bg-[var(--color-accent-soft)]/60'
          }`}
        >
          {inFlight
            ? <Loader2 className="h-3 w-3 animate-spin text-[var(--color-accent)]" aria-hidden="true" />
            : sum.failed
              ? <AlertTriangle className="h-3 w-3 text-[var(--color-bad)]" aria-hidden="true" />
              : <ListChecks className="h-3 w-3 text-[var(--color-accent)]" aria-hidden="true" />}
        </span>
        <span
          title={summaryText}
          className={`relative min-w-0 flex-1 truncate text-[11px] font-semibold tracking-[0.01em] ${
            inFlight
              ? 'text-[var(--color-ink)]'
              : sum.failed
                ? 'text-[var(--color-bad)]'
                : 'text-[var(--color-mute)] group-hover:text-[var(--color-ink)]'
          }`}
        >
          {summaryText}
        </span>
        <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-sheet)]/80 text-[var(--color-mute)] transition-colors group-hover:border-[var(--color-accent)]/45 group-hover:text-[var(--color-accent)]">
          <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden">
          <span
            className={`ask-progress-fill block h-full ${inFlight ? 'ask-progress-fill--live' : sum.failed ? 'ask-progress-fill--failed' : 'ask-progress-fill--done'}`}
            style={inFlight ? { width: `${pct}%` } : undefined}
          />
        </span>
      </button>
      {expanded && (
        <ol id={listId} aria-label="Steps" className="ask-trace-list mt-1.5 rounded-[9px] border border-[var(--color-line)] px-2 py-1.5">
          {trace.map((s, idx) => (
            <StepRow key={s.id} step={s} index={idx} last={idx === trace.length - 1} onGo={onGo} />
          ))}
        </ol>
      )}
    </div>
  );
}
