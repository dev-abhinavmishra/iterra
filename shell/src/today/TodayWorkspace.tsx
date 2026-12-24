import { useEffect, useMemo, useRef, useState } from 'react';
import { getISOWeek } from 'date-fns';
import {
  Play,
  Pause,
  Check,
  ArrowUpRight,
  Clock,
  BookOpen,
  Layers,
  FileText,
  Calendar,
  Sparkles,
  Plus,
  PanelRightOpen,
  Bookmark,
  Compass,
} from 'lucide-react';
import { PLACES, PLACE_MAP, formatEntityType } from '../places';
import type { Presence, SharedField, FeedItem, Entity, StoreEntity, IntakeWait } from '../hub';
import { sendTo } from '../hub';
import { openAsk } from '../ask-bridge';
import { isDemoLoaded, seedDemoSemester } from '../integration/demo';
import { readFollowUpTasks, saveFollowUpTask } from '../integration/identity';
import { PlanFromToday } from '../integration/StudySessionPlan';
import { canDraftNoteDeck, openNoteDeckDraft } from '../integration/ModalsHost';
import { studyCourses } from '../integration/studyPlan';
import { todayISO } from '../apps/rhythm/lib/dates';
import { subscribeShelf, togglePin, type ShelfPin } from '../shelf';
import { Badge, Button, Dialog, EmptyState, SectionHeader } from '../ui/primitives';
import {
  ObjectRow,
  type WorkspaceObject,
  toWorkspaceObject,
  iconForObjectType,
  formatRelativeTime,
} from '../ui/ObjectRow';
import './today.css';

const STALE_MS = 35000;
const isStale = (p: Presence | undefined) => !p || Date.now() - p.at > STALE_MS;

/* seed + reload — mounted places hold their stores in memory, so only a
   reload rehydrates every surface from the seeded envelopes (the Settings
   sample-semester row does the same) */
function loadSampleSemester() {
  void seedDemoSemester().then((r) => {
    if (r.ok) window.location.reload();
  });
}

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function focusMinutes(item: WorkspaceObject) {
  return [item.data?.plannedMinutes, item.data?.minutes, item.data?.estimatedMinutes].find(
    (value): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0,
  );
}

function hasPlanningBinding(item: WorkspaceObject, type: 'block' | 'commitment') {
  return item.app === 'syllabus' && !!item.id.trim() &&
    (item.raw?.type === type || item.url === `/apps/syllabus/?${type}=${encodeURIComponent(item.id)}`);
}

/* commitments carry data.status, blocks carry data.state — 'missed' stays
   open: it's unresolved and needs rescuing */
function isOpenWorkObject(item: WorkspaceObject) {
  return (
    item.data?.status !== 'done' &&
    item.data?.status !== 'completed' &&
    item.data?.status !== 'dropped' &&
    item.data?.state !== 'done' &&
    item.data?.state !== 'deferred'
  );
}

export interface TodayWorkspaceProps {
  presences: Record<string, Presence>;
  mounted?: string[];
  shared: Record<string, SharedField>;
  indexes: Record<string, Entity[]>;
  entities: StoreEntity[];
  feed: FeedItem[];
  intakes?: Record<string, IntakeWait>;
  activeCourseFilter?: string;
  selectedObject?: WorkspaceObject | null;
  onSelectObject?: (obj: WorkspaceObject) => void;
  onEnter: (id: string) => void;
  onGo: (url: string) => void;
}

/* ── iterra day brief ───────────────────────────────────────────────────
   Once a day, Today offers the assistant's headline trick: a one-tap day
   brief that reads the terrain and books the study blocks. It counts real
   open commitments due inside the week so the pitch is never generic;
   dismissal is per-day so it greets, not nags. Copy stays time-neutral —
   the card greets in the evening too. */

const BRIEF_DAY_KEY = 'iterra.v1.brief.day';
const BRIEF_PROMPT =
  'Brief my day — tell me what’s due soon, what’s already planned, and set up study blocks for my top priorities.';

function deadlinesThisWeek(entities: StoreEntity[]): number {
  const now = Date.now();
  const horizon = now + 7 * 86400000;
  let n = 0;
  for (const e of entities || []) {
    /* 'commitment' is syllabus's filed-work type — dueAt/status ride in
       data (see commitmentEntity in the syllabus adapter) */
    if (e?.type !== 'commitment') continue;
    const status = e.data?.status;
    if (typeof status === 'string' && status !== 'open') continue;
    const raw = e.data?.dueAt;
    const t = typeof raw === 'string' ? Date.parse(raw) : NaN;
    if (Number.isFinite(t) && t >= now - 86400000 && t <= horizon) n++;
  }
  return n;
}

function IterraBrief({ entities }: { entities: StoreEntity[] }) {
  const day = todayISO();
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(BRIEF_DAY_KEY) === day; } catch { return false; }
  });
  if (dismissed) return null;
  const n = deadlinesThisWeek(entities);
  const dismiss = () => {
    try { localStorage.setItem(BRIEF_DAY_KEY, day); } catch { /* ignore */ }
    setDismissed(true);
  };
  const brief = () => {
    dismiss();
    /* hand the prompt to the shell-level chat — it opens and sends once
       the Ask card is open */
    openAsk(BRIEF_PROMPT);
  };
  return (
    <section
      aria-label="iterra day brief"
      className="anim-rise flex flex-wrap items-center gap-3 rounded-[6px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)]/50 px-4 py-3"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)] text-[var(--color-accent)]">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-[11rem] flex-1">
        <div className="text-[13px] font-semibold text-[var(--color-ink)]">
          {n > 0 ? `iterra · ${n} deadline${n === 1 ? '' : 's'} in the next 7 days` : 'iterra · Day brief'}
        </div>
        <div className="text-[11.5px] text-[var(--color-mute)]">
          {n > 0
            ? 'I can brief your day and book study blocks around them.'
            : 'Ask me to brief your day — I’ll read what’s due and set things up.'}
        </div>
      </div>
      {/* actions drop under the copy on phones, sit inline from sm up */}
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <Button variant="primary" size="xs" onClick={brief}>
          Brief my day
        </Button>
        <Button variant="ghost" size="xs" onClick={dismiss}>
          Not now
        </Button>
      </div>
    </section>
  );
}

export function TodayWorkspace({
  presences,
  mounted = [],
  shared,
  indexes,
  entities,
  feed,
  intakes,
  activeCourseFilter = '',
  selectedObject,
  onSelectObject,
  onEnter,
  onGo,
}: TodayWorkspaceProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  /* heavy lists only need minute granularity — deriving a floored tick lets
     their memos skip recomputing on every one-second clock beat */
  const nowMin = Math.floor(now / 60_000) * 60_000;

  const [pins, setPins] = useState<ShelfPin[]>([]);
  useEffect(() => subscribeShelf(setPins), []);

  const [feedExpanded, setFeedExpanded] = useState(false);

  const [notice, setNotice] = useState<{ text: string; url?: string } | null>(null);
  const noticeSeq = useRef(0);
  const notify = (text: string, url?: string) => {
    const id = ++noticeSeq.current;
    setNotice({ text, url });
    window.setTimeout(() => setNotice((cur) => (noticeSeq.current === id ? null : cur)), 4000);
  };
  const [amountRoutine, setAmountRoutine] = useState<WorkspaceObject | null>(null);
  const [amountError, setAmountError] = useState('');
  const [checkingRoutine, setCheckingRoutine] = useState<string | null>(null);
  const checkInBusy = useRef(false);
  const [primaryBusy, setPrimaryBusy] = useState<string | null>(null);
  const checkInDay = todayISO(new Date(now));
  const checkIn = async (routine: WorkspaceObject, value?: number) => {
    if (checkInBusy.current) return;
    checkInBusy.current = true;
    setCheckingRoutine(routine.id);
    try {
      const result = await sendTo({
        to: 'rhythm', action: 'routine.check', entity: routine.raw,
        payload: { routineId: routine.id, date: checkInDay, value, scheduledOnly: true },
      });
      if (result.ok) {
        setAmountRoutine(null);
        notify(result.toast || (result.delivered === 'queued'
          ? 'Check-in queued. Open Attendance to finish saving it.' : 'Check-in saved.'), result.url || undefined);
      } else if (value !== undefined) setAmountError('Could not save the check-in. Try again.');
      else notify('Could not save the check-in. Try again.');
    } catch {
      if (value !== undefined) setAmountError('Could not save the check-in. Try again.');
      else notify('Could not save the check-in. Try again.');
    } finally {
      checkInBusy.current = false;
      setCheckingRoutine(null);
    }
  };

  const courseFilterLow = activeCourseFilter.trim().toLowerCase();
  const matchesCourseFilter = (c?: string, topic?: string) => {
    if (!courseFilterLow) return true;
    return (
      (c || '').toLowerCase() === courseFilterLow ||
      (topic || '').toLowerCase() === courseFilterLow
    );
  };

  /* ── 1. Active Session (Timer or Proof practice session) ── */
  const focusField = shared.focus;
  const fv = (focusField?.v || {}) as {
    running?: boolean;
    paused?: boolean;
    label?: string;
    course?: string;
    blockId?: string | null;
    endsAt?: number;
    remainingSec?: number;
    totalMin?: number;
  };
  /* running self-expires via endsAt — the timer publishes shared.focus
     once at start and ticks locally, so `at` aging mid-run is normal;
     paused keeps the 3-min heartbeat gate (a dead page stops beating) */
  const focusLive =
    fv.running === true
      ? !!fv.endsAt && fv.endsAt > now
      : fv.paused === true && !!focusField?.at && now - focusField.at < 3 * 60 * 1000;
  const focusSecLeft =
    fv.running && fv.endsAt
      ? Math.max(0, (fv.endsAt - now) / 1000)
      : fv.remainingSec ?? 0;

  const proofSession = shared.session?.v as { topic?: string; minutes?: number; active?: boolean } | undefined;
  const proofSessionLive =
    !!proofSession?.active && !!shared.session?.at && now - shared.session.at < 5 * 60 * 1000;
  const hasStudyCourses = useMemo(() => studyCourses(entities).length > 0, [entities]);
  const showStarterCards = !hasStudyCourses && !focusLive && !proofSessionLive;

  const timerCtl = (op: 'pause' | 'resume' | 'finish') => {
    void sendTo({ to: 'timer', action: 'timer.control', payload: { op } });
  };

  /* ── All unified WorkspaceObjects from canonical store + index mirrors ── */
  const allObjects = useMemo<WorkspaceObject[]>(() => {
    const out: WorkspaceObject[] = [];
    const seen = new Set<string>();
    for (const e of entities || []) {
      if (!e?.title || e.type === 'course' || e.type === 'term' || e.type === 'link' || e.type === 'event') continue;
      if (!matchesCourseFilter(e.course, e.topic)) continue;
      const w = toWorkspaceObject(e);
      const sig = `${w.app}|${w.url}|${w.title}`;
      seen.add(sig);
      out.push(w);
    }
    for (const [app, list] of Object.entries(indexes || {})) {
      for (const e of list || []) {
        if (!e?.title) continue;
        if (!matchesCourseFilter(e.course, e.topic)) continue;
        const url = e.url || `/apps/${app}/`;
        const sig = `${app}|${url}|${e.title}`;
        if (seen.has(sig)) continue;
        seen.add(sig);
        out.push({
          key: `${app}:${e.t || 'item'}:${e.id || e.title}`,
          app,
          type: e.t || 'item',
          id: e.id || e.title,
          title: e.title,
          sub: e.sub,
          course: e.course,
          topic: e.topic,
          url,
          updatedAt: e.at,
        });
      }
    }
    return out.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entities, indexes, courseFilterLow]);

  /* ── 2. Resume Working: the actual object most recently worked on ── */
  const resumeObject = useMemo<WorkspaceObject | null>(() => {
    // Check shared.noteActive first if fresh
    const na = shared.noteActive;
    if (na?.v?.title && na.at && nowMin - na.at < 30 * 60_000) {
      const v = na.v as { app: string; id: string; title: string; at?: number };
      const match = allObjects.find((o) => o.app === v.app && o.type === 'note' &&
        (v.id ? o.id === v.id : o.title === v.title));
      if (match) return match;
      if (!courseFilterLow && v.id) {
        return {
          key: `${v.app}:note:${v.id}`,
          app: v.app,
          type: 'note',
          id: v.id,
          title: v.title,
          url: `/apps/${v.app}/?note=${encodeURIComponent(v.id)}`,
          updatedAt: v.at || na.at,
        };
      }
    }
    // Check shared.deck if fresh
    const dk = shared.deck;
    if (dk?.v?.deck && dk.at && nowMin - dk.at < 30 * 60_000) {
      const match = allObjects.find((o) => o.app === 'flashcards' && o.title === dk.v.deck);
      if (match) return match;
    }
    // Otherwise newest concrete object (note, deck, problem, attempt, assessment, block)
    return (
      allObjects.find((o) =>
        ['note', 'deck', 'problem', 'attempt', 'quiz', 'assessment', 'block', 'commitment'].includes(o.type),
      ) ||
      allObjects[0] ||
      null
    );
  }, [shared.noteActive, shared.deck, allObjects, nowMin, courseFilterLow]);

  /* ── This Week strip: session entities stamp createdAt at the session's
     own end (a backfilled row lands on its study day), so bucketed minutes
     read as a honest 7-day ledger — hidden when the week is empty. */
  const weekStrip = useMemo(() => {
    const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    /* calendar dates, not 86400s offsets — a DST 23h/25h day would drift
       an arithmetic bucket */
    const dayStart = (back: number) => {
      const d = new Date(nowMin);
      d.setDate(d.getDate() - back);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    };
    const bounds = Array.from({ length: 7 }, (_, i) => dayStart(6 - i));
    const days = bounds.map((b, i) => ({
      label: DAYS[new Date(b).getDay()],
      mins: 0,
      today: i === 6,
    }));
    const day0 = bounds[0];
    let total = 0;
    for (const e of entities || []) {
      if (e.type !== 'session') continue;
      const mins = typeof e.data?.minutes === 'number' ? e.data.minutes : 0;
      if (mins <= 0) continue;
      const at =
        typeof e.data?.endedAt === 'number' ? e.data.endedAt
        : typeof e.createdAt === 'number' ? e.createdAt
        : e.updatedAt;
      if (typeof at !== 'number' || at < day0 || at > nowMin + 3600_000) continue;
      if (!matchesCourseFilter(e.course, e.topic)) continue;
      let di = 0;
      while (di < 6 && at >= bounds[di + 1]) di++;
      days[di].mins += mins;
      total += mins;
    }
    if (!total) return null;
    return { days, total, max: Math.max(...days.map((d) => d.mins), 1) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entities, nowMin, courseFilterLow]);

  /* ── 3. Next Up: Scheduled work blocks & commitments ── */
  const scheduledWork = useMemo(() => {
    const nb = shared.today?.v?.nextBlock as
      | { id?: string; title?: string; minutes?: number; course?: string; courseId?: string;
          commitmentId?: string; materialRef?: string; plannedDate?: string }
      | undefined;

    const allBC = allObjects.filter((o) => o.type === 'block' || o.type === 'commitment');
    /* a block completed while syllabus was cold must not linger here */
    const isLive = isOpenWorkObject;
    const blocksAndCommitments = allBC.filter(isLive);

    blocksAndCommitments.sort((a, b) => {
      const da = typeof a.dueAt === 'number' ? a.dueAt : a.dueAt ? Date.parse(String(a.dueAt)) : Infinity;
      const db = typeof b.dueAt === 'number' ? b.dueAt : b.dueAt ? Date.parse(String(b.dueAt)) : Infinity;
      if (da !== db) return da - db;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    /* shared.today.nextBlock goes stale when a bound session marks its block
       done while syllabus is cold — if the live object exists and says done,
       skip it rather than fabricating a finished slip as next up */
    const nextBlockId = typeof nb?.id === 'string' && nb.id.trim() ? nb.id : undefined;
    const isMatchingBlock = (item: WorkspaceObject) => hasPlanningBinding(item, 'block') &&
      (!nb?.course || !item.course || item.course.toLowerCase() === nb.course.toLowerCase());
    const nbDone = nextBlockId ? allBC.some((o) => isMatchingBlock(o) && o.id === nextBlockId && !isLive(o)) : false;

    let primary: WorkspaceObject | null = null;
    if (nb?.title && matchesCourseFilter(nb.course) && !nbDone) {
      // A published ID is authoritative even before the corresponding row is
      // loaded. Use title matching only for older publications without IDs.
      const match = blocksAndCommitments.find((item) => isMatchingBlock(item) &&
        (nextBlockId ? item.id === nextBlockId : item.title === nb.title));
      const publishedData = {
        minutes: nb.minutes,
        commitmentId: nb.commitmentId,
        materialRef: nb.materialRef,
        plannedDate: nb.plannedDate,
      };
      if (match) {
        primary = nextBlockId ? {
          ...match,
          course: match.course ?? nb.course,
          courseId: match.courseId ?? nb.courseId,
          data: { ...publishedData, ...match.data },
        } : match;
      } else {
        primary = {
          key: `syllabus:block:${nextBlockId || 'next'}`,
          app: 'syllabus',
          type: 'block',
          id: nextBlockId || '',
          title: nb.title,
          course: nb.course,
          courseId: nb.courseId,
          url: nextBlockId ? `/apps/syllabus/?block=${encodeURIComponent(nextBlockId)}` : '/apps/syllabus/',
          data: publishedData,
        };
      }
    }
    if (!primary && blocksAndCommitments.length > 0) {
      primary = blocksAndCommitments[0];
    }

    const queue = blocksAndCommitments.filter((b) => !primary || b.key !== primary.key).slice(0, 4);
    return { primary, queue };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared.today, allObjects, courseFilterLow]);

  /* 'Scheduled Next' should admit when it's late — a slipped block or a
     past-due commitment wears a warn badge instead of blending in. */
  const primaryLate = useMemo(() => {
    const p = scheduledWork.primary;
    if (!p) return null;
    if (
      p.type === 'block' &&
      (p.data?.state === 'planned' || p.data?.state === 'missed') &&
      typeof p.data?.plannedDate === 'string'
    ) {
      const d = new Date(now);
      const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (p.data.plannedDate < today) {
        return `slipped · was ${new Date(`${p.data.plannedDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      }
    }
    if (p.dueAt != null) {
      const ms = typeof p.dueAt === 'number' ? p.dueAt : Date.parse(String(p.dueAt));
      if (!Number.isNaN(ms) && ms !== 0 && ms <= now) return 'overdue';
    }
    return null;
  }, [scheduledWork, now]);

  /* ── 4. Review & Follow-Up: Due cards, due problems, open routines ── */
  const reviewItems = useMemo(() => {
    const items: {
      id: string;
      app: string;
      typeLabel: string;
      title: string;
      detail: string;
      course?: string;
      actionLabel: string;
      url: string;
      object?: WorkspaceObject;
      /* send a 'routine.check' intake instead of navigating — the rail
         surfaces the handler's toast and the republished entity flips
         this row's state */
      inlineCheck?: boolean;
      /* how many underlying items this row represents — summary rows cover
         N due cards/problems/routines, so the hero stat sums these rather
         than counting rows */
      due?: number;
    }[] = [];

    // Flashcard decks with due cards
    const decks = allObjects.filter(
      (o) => o.app === 'flashcards' && o.type === 'deck' && matchesCourseFilter(o.course, o.topic),
    );
    const dueCardsInStore = entities.filter(
      (e) =>
        e.type === 'card' &&
        matchesCourseFilter(e.course, e.topic) &&
        typeof e.data?.dueAt === 'number' &&
        (e.data.dueAt as number) <= nowMin,
    );

    const addedDeckIds = new Set<string>();
    for (const d of decks) {
      const dueFromData = typeof d.data?.due === 'number' ? d.data.due : null;
      const dueFromSub = d.sub?.match(/(\d+)\s+due/)?.[1] ? Number(d.sub.match(/(\d+)\s+due/)![1]) : null;
      const dueFromCards = dueCardsInStore.filter((c) => c.data?.deckId === d.id).length;
      const dueCount = Math.max(dueFromData ?? 0, dueFromSub ?? 0, dueFromCards);
      if (dueCount > 0) {
        addedDeckIds.add(d.id);
        items.push({
          id: `deck:${d.id}`,
          app: 'flashcards',
          typeLabel: 'Flashcards',
          title: d.title,
          detail: `${dueCount} card${dueCount === 1 ? '' : 's'} due for review`,
          due: dueCount,
          course: d.course,
          actionLabel: 'Review deck',
          url: d.url,
          object: d,
        });
      }
    }

    // Fallback if flashcards presence reports due cards not yet itemized
    const fcSummaryDue = (presences['flashcards']?.summary as any)?.due;
    const totalDueCards = Math.max(
      typeof fcSummaryDue === 'number' ? fcSummaryDue : 0,
      dueCardsInStore.length,
    );
    if (items.length === 0 && totalDueCards > 0 && !courseFilterLow) {
      items.push({
        id: 'flashcards-due-summary',
        app: 'flashcards',
        typeLabel: 'Flashcards',
        title: `${totalDueCards} card${totalDueCards === 1 ? '' : 's'} due across decks`,
        detail: 'Ready for active recall review',
        due: totalDueCards,
        actionLabel: 'Start review',
        url: '/apps/flashcards/',
      });
    }

    // Proof problems due
    const dueProblems = allObjects.filter(
      (o) =>
        o.app === 'proof' &&
        matchesCourseFilter(o.course, o.topic) &&
        o.dueAt != null &&
        (typeof o.dueAt === 'number' ? o.dueAt : Date.parse(String(o.dueAt))) <= nowMin,
    );
    for (const p of dueProblems.slice(0, 3)) {
      items.push({
        id: `proof:${p.id}`,
        app: 'proof',
        typeLabel: 'Calculations',
        title: p.title,
        detail: p.sub ? `Topic: ${p.sub}` : 'Scheduled for review',
        course: p.course,
        actionLabel: 'Attempt problem',
        url: p.url,
        object: p,
      });
    }
    const proofSummaryDue = (presences['proof']?.summary as any)?.due;
    if (dueProblems.length === 0 && typeof proofSummaryDue === 'number' && proofSummaryDue > 0 && !courseFilterLow) {
      const firstProb = allObjects.find((o) => o.app === 'proof' && o.type === 'problem');
      items.push({
        id: 'proof-due-summary',
        app: 'proof',
        typeLabel: 'Calculations',
        title: firstProb ? firstProb.title : `${proofSummaryDue} problem${proofSummaryDue === 1 ? '' : 's'} due for review`,
        detail: `${proofSummaryDue} calculation review${proofSummaryDue === 1 ? '' : 's'} scheduled`,
        due: proofSummaryDue,
        course: firstProb?.course,
        actionLabel: 'Open workbench',
        url: firstProb?.url || '/apps/proof/',
        object: firstProb,
      });
    }

    const currentRoutines = allObjects.filter(row => row.app === 'rhythm' && row.type === 'routine' &&
      row.data?.checkInDate === checkInDay);
    for (const routine of currentRoutines.filter(row => row.data?.checkInPending === true).slice(0, 2)) {
      const check = routine.data?.measure === 'check';
      const amount = routine.data?.todayValue;
      const target = routine.data?.todayTarget;
      const unit = typeof routine.data?.unit === 'string' ? routine.data.unit : '';
      items.push({
        id: `rhythm:${routine.id}`,
        app: 'rhythm',
        typeLabel: 'Attendance',
        title: routine.title,
        detail: !check && typeof amount === 'number' && typeof target === 'number'
          ? `${amount} of ${target}${unit ? ` ${unit}` : ''} logged today` : 'Scheduled today',
        course: routine.course,
        actionLabel: check ? 'Log routine' : 'Log amount',
        url: routine.url,
        object: routine,
        inlineCheck: true,
      });
    }
    const pendingRoutines = (presences.rhythm?.summary as { pending?: number } | undefined)?.pending ?? shared.register?.v?.pending;
    if (!courseFilterLow && !currentRoutines.length && typeof pendingRoutines === 'number' && pendingRoutines > 0) {
      items.push({
        id: 'rhythm-pending', app: 'rhythm', typeLabel: 'Attendance',
        title: `${pendingRoutines} routine${pendingRoutines === 1 ? '' : 's'} open today`,
        detail: 'Review the register before checking in.',
        due: pendingRoutines,
        actionLabel: 'Open Attendance', url: '/apps/rhythm/',
      });
    }

    // Assessments flagged for review
    const flaggedScans = entities.filter(
      (e) => e.app === 'gradestack' && e.data?.needsReview === true && matchesCourseFilter(e.course, e.topic),
    );
    for (const sc of flaggedScans.slice(0, 2)) {
      const w = toWorkspaceObject(sc);
      items.push({
        id: `scan:${sc.id}`,
        app: 'gradestack',
        typeLabel: 'Assessments',
        title: w.title,
        detail: 'Scanned sheet flagged for manual verification',
        course: w.course,
        actionLabel: 'Verify scan',
        url: w.url,
        object: w,
      });
    }

    /* open follow-up tasks — a diverged attempt or flagged assessment that
       spawned "retry this" work sits invisible until scheduled. Surface
       open ones so triage happens from Today, not by remembering. */
    for (const e of entities) {
      if (e.type !== 'followup' || e.data?.status !== 'open') continue;
      if (!matchesCourseFilter(e.course, e.topic)) continue;
      const w = toWorkspaceObject(e);
      items.push({
        id: `followup:${e.id}`,
        app: e.app,
        typeLabel: PLACE_MAP[e.app]?.label || 'Follow-up',
        title: w.title,
        detail: 'Follow-up created — not yet scheduled',
        course: w.course,
        actionLabel: 'Review',
        url: w.url,
        object: w,
      });
      if (items.filter((i) => i.id.startsWith('followup:')).length >= 3) break;
    }

    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allObjects, entities, presences, shared.register, nowMin, courseFilterLow, checkInDay]);

  /* ── 5. Course Overview: Grouped by course with real counts ── */
  const courseGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        code: string;
        name?: string;
        tasks: number;
        dueCards: number;
        materials: number;
        problems: number;
        latestGrade?: { title: string; pct?: number };
        nextItem?: WorkspaceObject;
      }
    >();

    const ensure = (rawCode: string, name?: string) => {
      const k = rawCode.trim().toLowerCase();
      if (!k || k === 'unfiled') return null;
      if (courseFilterLow && k !== courseFilterLow) return null;
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          code: rawCode.trim(),
          name,
          tasks: 0,
          dueCards: 0,
          materials: 0,
          problems: 0,
        });
      } else if (name && !map.get(k)!.name) {
        map.get(k)!.name = name;
      }
      return map.get(k)!;
    };

    for (const e of entities) {
      if (e.type === 'course') {
        const code = (e.data?.code as string) || e.course || e.title || '';
        const name = e.title && e.title !== code ? e.title : (e.data?.name as string) || undefined;
        if (code) ensure(code, name);
      }
    }

    for (const o of allObjects) {
      const code = o.course;
      if (!code) continue;
      const g = ensure(code);
      if (!g) continue;
      if (o.type === 'block' || o.type === 'commitment') {
        /* blocks carry data.state, commitments data.status — check both so
           stamped/dropped/deferred work doesn't count as an open task.
           'missed' stays counted: it's unresolved and needs rescuing. */
        if (isOpenWorkObject(o)) {
          g.tasks++;
          if (!g.nextItem) g.nextItem = o;
        }
      } else if (o.type === 'card') {
        if (typeof o.dueAt === 'number' && o.dueAt <= nowMin) g.dueCards++;
      } else if (o.type === 'deck' && typeof o.data?.due === 'number') {
        g.dueCards = Math.max(g.dueCards, o.data.due);
      } else if (o.type === 'note' || o.type === 'source') {
        g.materials++;
      } else if (o.type === 'problem') {
        g.problems++;
      } else if (o.type === 'grade' || o.type === 'assessment') {
        if (!g.latestGrade) {
          g.latestGrade = {
            title: o.title,
            pct: typeof o.data?.pct === 'number' ? Math.round(o.data.pct) : undefined,
          };
        }
      }
    }

    return [...map.values()];
  }, [entities, allObjects, nowMin, courseFilterLow]);

  /* ── 6. Recent Work (concrete objects, deduplicated) ── */
  const recentWork = useMemo(() => {
    return allObjects
      .filter((o) => o.type !== 'card' && o.type !== 'entry')
      .slice(0, 8);
  }, [allObjects]);
  const hasLeftColumnContent = Boolean(
    resumeObject || showStarterCards || scheduledWork.primary || recentWork.length > 0,
  );

  const startBoundTimer = (item: WorkspaceObject) => {
    const mins = focusMinutes(item) ?? 25;
    const course = item.course || '';
    const isBoundBlock = hasPlanningBinding(item, 'block');
    const blockParam = isBoundBlock ? `&block=${encodeURIComponent(item.id)}` : '';
    /* canonical bindings survive onto the session record: courseId for the
       course pin, mat for material provenance (review slips carry their
       materialRef so the session files a practicedIn edge to the source),
       and a commitment's own id so the session files back against it */
    const courseIdParam = item.courseId ? `&courseId=${encodeURIComponent(item.courseId)}` : '';
    const matRef = item.data?.materialRef as string;
    const matParam = matRef ? `&mat=${encodeURIComponent(matRef)}` : '';
    const commitmentId = hasPlanningBinding(item, 'commitment')
      ? item.id
      : isBoundBlock && typeof item.data?.commitmentId === 'string'
        ? item.data.commitmentId
        : '';
    const commitmentParam = commitmentId.trim() ? `&commitment=${encodeURIComponent(commitmentId)}` : '';
    const url =
      `/apps/timer/?intent=${encodeURIComponent(item.title)}&minutes=${mins}` +
      `${course ? `&course=${encodeURIComponent(course)}` : ''}` +
      `${courseIdParam}${matParam}${commitmentParam}` +
      `&from=${encodeURIComponent(item.app)}${blockParam}` +
      `&autostart=1` +
      `&return=${encodeURIComponent(`/apps/${item.app}`)}`;
    onGo(url);
  };

  /* Next Up mutations share one in-flight slot — a double-click on
     "Tomorrow" or "Mark done" must not fire the same send twice */
  const primarySend = (
    action: 'commitment.done' | 'block.defer' | 'block.done',
    payload: Record<string, unknown>,
    verb: string,
    failText: string,
  ) => {
    const o = scheduledWork.primary;
    if (!o || primaryBusy) return;
    setPrimaryBusy(action);
    void sendTo({
      to: 'syllabus',
      action,
      entity: o.raw ?? { app: o.app, type: o.type, id: o.id, key: o.key, title: o.title },
      payload,
    })
      .then((r: any) => {
        if (!r?.ok) {
          notify(failText);
          return;
        }
        notify(
          r.toast ||
            (r.delivered === 'direct'
              ? `${verb} — ${o.title}`
              : 'Queued. It will appear in Planning when you next open it.'),
          r.delivered === 'direct' ? undefined : r.url,
        );
      })
      .catch(() => notify(failText))
      .finally(() => setPrimaryBusy(null));
  };

  /* ── Hero: greeting, live clock, and the day's headline stats ── */
  const heroNow = new Date(now);
  const heroWeekday = heroNow.toLocaleDateString('en-US', { weekday: 'long' });
  const heroDate = heroNow.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const heroHour = heroNow.getHours();
  const heroGreeting =
    heroHour < 5 ? 'Up late' : heroHour < 12 ? 'Good morning' : heroHour < 17 ? 'Good afternoon' : 'Good evening';
  const heroTime = heroNow.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const heroTodayMins = weekStrip?.days[6]?.mins ?? 0;
  const heroMinsLabel =
    heroTodayMins >= 60
      ? `${Math.floor(heroTodayMins / 60)}h${heroTodayMins % 60 ? ` ${heroTodayMins % 60}m` : ''}`
      : `${heroTodayMins}m`;
  /* open slips count every live block/commitment — course-less work still
     counts even though it can't join a course group */
  const heroOpenWork = allObjects.reduce(
    (n, o) => n + ((o.type === 'block' || o.type === 'commitment') && isOpenWorkObject(o) ? 1 : 0),
    0,
  );
  /* summary rows cover N underlying items — sum `due`, not rows */
  const heroReviewDue = reviewItems.reduce((s, i) => s + (i.due ?? 1), 0);
  const heroPl = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const heroSubParts: string[] = [];
  if (heroOpenWork > 0) heroSubParts.push(`${heroOpenWork} open slip${heroOpenWork === 1 ? '' : 's'}`);
  if (heroReviewDue > 0) heroSubParts.push(`${heroReviewDue} review${heroReviewDue === 1 ? '' : 's'} due`);
  if (courseGroups.length > 0) heroSubParts.push(heroPl(courseGroups.length, 'course'));
  const heroFirstReview = reviewItems[0];

  /* live instrument clock — the hero's seconds hand sweeps with the same
     `now` tick that drives the countdowns below */
  const clockSecA =
    (heroNow.getSeconds() + heroNow.getMilliseconds() / 1000) * 6;
  const clockMinA = (heroNow.getMinutes() + heroNow.getSeconds() / 60) * 6;
  const clockHourA = ((heroNow.getHours() % 12) + heroNow.getMinutes() / 60) * 30;

  /* instrument date window — ISO week + day-of-year, UTC-safe so the readout
     can't slip a day around midnight */
  const heroDayOfYear = Math.floor(
    (Date.UTC(heroNow.getFullYear(), heroNow.getMonth(), heroNow.getDate()) -
      Date.UTC(heroNow.getFullYear(), 0, 0)) /
      86400000,
  );
  /* date-fns ISO week — the week belongs to its Thursday's year, so dates
     around New Year read WK 01/53 correctly instead of hand-rolled math */
  const heroIsoWeek = getISOWeek(heroNow);
  const clockTicks = Array.from({ length: 60 }, (_, i) => {
    const a = ((i * 6 - 90) * Math.PI) / 180;
    const major = i % 5 === 0;
    const r1 = major ? 78 : 82;
    const r2 = 89;
    return (
      <line
        key={i}
        x1={100 + r1 * Math.cos(a)}
        y1={100 + r1 * Math.sin(a)}
        x2={100 + r2 * Math.cos(a)}
        y2={100 + r2 * Math.sin(a)}
        className={major ? 'today-clock-tick major' : 'today-clock-tick'}
      />
    );
  });

  return (
    <div className="terrain-map min-h-full">
      {amountRoutine && (
        <Dialog open title="Log routine amount" subtitle={amountRoutine.title} onClose={() => { if (!checkingRoutine) setAmountRoutine(null); }}>
          <form className="space-y-3" onSubmit={event => {
            event.preventDefault();
            const amount = Number(new FormData(event.currentTarget).get('amount'));
            if (!Number.isFinite(amount) || amount <= 0) { setAmountError('Enter an amount greater than zero.'); return; }
            if (amountRoutine.data?.checkInDate !== checkInDay) { setAmountError('The date changed. Reopen the check-in for today.'); return; }
            setAmountError('');
            void checkIn(amountRoutine, amount);
          }}>
            <label className="block text-sm">
              <span>Amount completed{typeof amountRoutine.data?.unit === 'string' ? ` (${amountRoutine.data.unit})` : ''}</span>
              <input type="number" required min="0" step="any" name="amount" className="it-input mt-1 w-full" />
            </label>
            {amountError && <p role="alert" className="text-sm text-[var(--color-bad)]">{amountError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" size="sm" disabled={!!checkingRoutine} onClick={() => setAmountRoutine(null)}>Cancel</Button>
              <Button type="submit" size="sm" variant="primary" disabled={!!checkingRoutine}>{checkingRoutine ? 'Saving…' : 'Save check-in'}</Button>
            </div>
          </form>
        </Dialog>
      )}
      <h1 className="sr-only">Today — workspace overview</h1>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Toast / action notification */}
        {notice && (
          <div
            role="status"
            className="anim-rise flex items-center justify-between gap-3 rounded-[6px] border border-[var(--color-accent)] bg-[var(--color-accent-soft)] px-3.5 py-2 text-[12.5px] text-[var(--color-accent)]"
          >
            <span className="font-medium">{notice.text}</span>
            {notice.url && (
              <button
                type="button"
                onClick={() => onGo(notice.url!)}
                className="font-semibold underline cursor-pointer"
              >
                Open →
              </button>
            )}
          </div>
        )}

        {/* ── Today hero: greeting, live stats, atlas instrument ── */}
        <section className="today-hero print:hidden" aria-label="Today overview">
          <div className="atlas-stars" aria-hidden="true" />
          <div className="today-contours" aria-hidden="true" />
          <div className="today-hero-copy">
            <div className="today-hero-eyebrow">
              <svg className="today-hero-glyph" viewBox="0 0 12 12" aria-hidden="true">
                <rect x="2.4" y="2.4" width="7.2" height="7.2" transform="rotate(45 6 6)" />
              </svg>
              {heroWeekday} · {heroDate} · {heroTime}
            </div>
            <h2 className="today-hero-title">
              {heroGreeting}.<em>{focusLive ? ' Stay with it.' : ' Here’s the day.'}</em>
            </h2>
            <p className="today-hero-sub">
              {focusLive ? (
                <>
                  Focus session live — <strong>{fv.label || 'focus'}</strong>
                  {fv.course ? ` · ${fv.course}` : ''} ·{' '}
                  <strong>{fmtClock(focusSecLeft)}</strong> left.
                </>
              ) : heroSubParts.length > 0 ? (
                <>
                  {heroSubParts.join(' · ')}.
                </>
              ) : (
                'Start with a course, a note or a focused study session.'
              )}
            </p>
            <div className="today-hero-actions">
              <button type="button" className="today-hero-btn" onClick={() => onEnter('timer')}>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Start focus
              </button>
              <button type="button" className="today-hero-btn secondary" onClick={() => onEnter('syllabus')}>
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Plan the day
              </button>
              {heroFirstReview ? (
                <button
                  type="button"
                  className="today-hero-btn secondary"
                  onClick={() => onGo(heroFirstReview.url)}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  {heroFirstReview.actionLabel}
                </button>
              ) : (
                <button type="button" className="today-hero-link" onClick={() => onGo('#/library')}>
                  Browse the library <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <dl className="today-hero-stats">
              <div className="today-hero-stat">
                <dt>Logged today</dt>
                <dd>{heroMinsLabel}</dd>
              </div>
              <div className="today-hero-stat">
                <dt>To review</dt>
                <dd>{heroReviewDue}</dd>
              </div>
              <div className="today-hero-stat">
                <dt>Open work</dt>
                <dd>{heroOpenWork}</dd>
              </div>
              <div className="today-hero-stat">
                <dt>Courses</dt>
                <dd>{courseGroups.length}</dd>
              </div>
            </dl>
          </div>
          <div className="today-instrument" aria-hidden="true">
            <div className="atlas-dial">
              <span>N</span><span>E</span><span>S</span><span>W</span>
            </div>
            <div className="atlas-orbit atlas-orbit-back" />
            <svg className="today-clock" viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="100" cy="100" r="94" className="today-clock-rim" />
              {clockTicks}
              <g className="today-clock-hand hour" transform={`rotate(${clockHourA} 100 100)`}>
                <line x1="100" y1="100" x2="100" y2="58" />
              </g>
              <g className="today-clock-hand min" transform={`rotate(${clockMinA} 100 100)`}>
                <line x1="100" y1="100" x2="100" y2="42" />
              </g>
              <g className="today-clock-hand sec" transform={`rotate(${clockSecA} 100 100)`}>
                <line x1="100" y1="114" x2="100" y2="30" />
                <circle cx="100" cy="120" r="3.5" />
              </g>
              <circle cx="100" cy="100" r="4.5" className="today-clock-pin" />
            </svg>
            <div className="atlas-orbit atlas-orbit-front"><i /></div>
            <div className="atlas-flight"><i /></div>
            <div className="today-clock-readout">
              WK {String(heroIsoWeek).padStart(2, '0')} · DAY {heroDayOfYear}
            </div>
          </div>
        </section>

        {/* ── 1. ACTIVE SESSION BANNER (shown when Timer or Proof session is live) ── */}
        {focusLive && (
          <section
            aria-label="Active focus session"
            className="anim-rise rounded-[6px] border border-[var(--color-accent)] bg-[var(--color-accent-soft)]/75 p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    fv.paused ? 'bg-[var(--color-warn)]' : 'bg-[var(--color-accent)] live-dot'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-accent)]">
                      {fv.paused ? 'Focus Session Paused' : 'Active Focus Session'}
                    </span>
                    {fv.course && (
                      <Badge
                        tone="accent"
                        onClick={() => onGo(`#/c/${encodeURIComponent(fv.course!)}`)}
                      >
                        {fv.course}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[var(--color-ink)] truncate">
                    {fv.label || 'Focus Session'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 print:hidden">
                <div className="rounded-[5px] border border-[var(--color-line-2)] bg-[var(--color-sheet)] px-3 py-1 font-mono text-[16px] font-semibold tabular-nums text-[var(--color-ink)]">
                  {fmtClock(focusSecLeft)}
                  {typeof fv.totalMin === 'number' && (
                    <span className="ml-1.5 text-[11px] font-normal text-[var(--color-faint)]">
                      / {fv.totalMin}m
                    </span>
                  )}
                </div>

                {fv.running ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Pause className="h-3.5 w-3.5" />}
                    onClick={() => timerCtl('pause')}
                  >
                    Pause
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Play className="h-3.5 w-3.5" />}
                    onClick={() => timerCtl('resume')}
                  >
                    Resume
                  </Button>
                )}

                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Check className="h-3.5 w-3.5" />}
                  onClick={() => timerCtl('finish')}
                >
                  Finish &amp; Log
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEnter('timer')}
                >
                  Open Timer →
                </Button>
              </div>
            </div>
          </section>
        )}

        {!focusLive && proofSessionLive && (
          <section
            aria-label="Active calculation session"
            className="anim-rise flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--color-accent)] bg-[var(--color-accent-soft)]/70 px-4 py-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="live-dot h-2 w-2 rounded-full bg-[var(--color-accent)]" />
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                Active Practice Session
              </span>
              <span className="text-[13.5px] font-semibold text-[var(--color-ink)]">
                {proofSession?.topic || 'Calculation practice'}
                {proofSession?.minutes ? ` · ${proofSession.minutes}m` : ''}
              </span>
            </div>
            <Button variant="primary" size="xs" onClick={() => onEnter('proof')}>
              Return to Calculations →
            </Button>
          </section>
        )}

        {!focusLive && !proofSessionLive && (
          <>
            <IterraBrief entities={entities} />
            <PlanFromToday entities={entities} courseFilter={activeCourseFilter} onGo={onGo} />
          </>
        )}

        {/* ── Pinned Shelf Strip (when items are pinned) ── */}
        {pins.length > 0 && (
          <section aria-label="Pinned items" className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
              <Bookmark className="h-3 w-3 text-[var(--color-accent)]" />
              Pinned
            </span>
            {pins.slice(0, 8).map((p) => (
              <div
                key={p.url}
                className="inline-flex items-center rounded-[5px] border border-[var(--color-line)] bg-[var(--color-sheet)] text-[12px]"
              >
                <button
                  type="button"
                  onClick={() => onGo(p.url)}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-left hover:text-[var(--color-accent)] cursor-pointer"
                >
                  <span className="font-mono text-[10px] uppercase text-[var(--color-faint)]">
                    {PLACE_MAP[p.app]?.label || p.app}
                  </span>
                  <span className="max-w-[180px] truncate font-medium text-[var(--color-ink)]">
                    {p.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePin(p)}
                  aria-label={`Unpin ${p.title}`}
                  title="Unpin from shelf"
                  className="border-l border-[var(--color-line)] px-1.5 py-1 text-[10px] text-[var(--color-faint)] hover:text-[var(--color-bad)] cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}
          </section>
        )}

        {/* ── Primary Workstation Grid: Left (Resume + Next Up + Recent) / Right (Review + Courses) ── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Keep the 7/5 split when there is left-side work; don't leave a
              phantom seven-column item when courses exist without recent or
              scheduled work. */}
          {hasLeftColumnContent && <div className="space-y-6 lg:col-span-7">
            {/* ── 2. RESUME WORKING ── */}
            {(resumeObject || showStarterCards) && <section aria-label={showStarterCards && !resumeObject ? 'Get started' : 'Pick up where you left off'} className="anim-rise" style={{ animationDelay: '40ms' }}>
              <SectionHeader title={showStarterCards && !resumeObject ? 'Get started' : 'Pick up where you left off'} />
              {resumeObject ? (
                <div className="rounded-[6px] border border-[var(--color-line-2)] bg-[var(--color-sheet)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--color-line)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                        {iconForObjectType(resumeObject.type, resumeObject.app)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                            {formatEntityType(resumeObject.type)}
                          </span>
                          <span className="text-[var(--color-faint)]">·</span>
                          <span className="text-[11.5px] text-[var(--color-mute)]">
                            {PLACE_MAP[resumeObject.app]?.label || resumeObject.app}
                          </span>
                          {resumeObject.course && (
                            <Badge
                              tone="accent"
                              onClick={() => onGo(`#/c/${encodeURIComponent(resumeObject.course!)}`)}
                            >
                              {resumeObject.course}
                            </Badge>
                          )}
                          {resumeObject.updatedAt ? (
                            <span className="text-[11px] text-[var(--color-faint)]">
                              · {formatRelativeTime(resumeObject.updatedAt)}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-1 text-[16px] font-semibold text-[var(--color-ink)] leading-snug">
                          {resumeObject.title}
                        </h3>
                        {resumeObject.sub && (
                          <p className="mt-0.5 text-[12.5px] text-[var(--color-mute)]">{resumeObject.sub}</p>
                        )}
                        {showStarterCards && (
                          <p className="mt-1 text-[12px] text-[var(--color-mute)]">
                            Set up courses to organize this saved work and build a study plan.
                          </p>
                        )}
                      </div>
                    </div>

                    {onSelectObject && (
                      <Button
                        variant="ghost"
                        size="xs"
                        icon={<PanelRightOpen className="h-3.5 w-3.5" />}
                        onClick={() => onSelectObject(resumeObject)}
                      >
                        Details
                      </Button>
                    )}
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[var(--color-line)] pt-3">
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<ArrowUpRight className="h-3.5 w-3.5" />}
                      onClick={() => {
                        onSelectObject?.(resumeObject);
                        onGo(resumeObject.url);
                      }}
                    >
                      Continue in {PLACE_MAP[resumeObject.app]?.label || resumeObject.app}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Clock className="h-3.5 w-3.5" />}
                      onClick={() => startBoundTimer(resumeObject)}
                    >
                      Start 25m Focus
                    </Button>
                    {showStarterCards && (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Calendar className="h-3.5 w-3.5" />}
                        onClick={() => onEnter('syllabus')}
                      >
                        Set Up Courses
                      </Button>
                    )}
                    {canDraftNoteDeck(resumeObject) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Layers className="h-3.5 w-3.5" />}
                        onClick={() => void openNoteDeckDraft(resumeObject, notify)}
                      >
                        Create Flashcards
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<FileText className="h-4 w-4" />}
                  title="Start with your courses"
                  description="Add deadlines to see what’s coming up. You can also start with a note or deck."
                  actions={
                    <>
                      <Button variant="primary" size="xs" icon={<Calendar className="h-3.5 w-3.5" />} onClick={() => onEnter('syllabus')}>
                        Set Up Courses
                      </Button>
                      <Button variant="secondary" size="xs" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onEnter('ink')}>
                        New Note
                      </Button>
                      <Button variant="secondary" size="xs" icon={<Sparkles className="h-3.5 w-3.5" />} onClick={() => onEnter('margin')}>
                        Import Study Material
                      </Button>
                      <Button variant="secondary" size="xs" icon={<Layers className="h-3.5 w-3.5" />} onClick={() => onEnter('flashcards')}>
                        Create Deck
                      </Button>
                      <Button variant="ghost" size="xs" icon={<Compass className="h-3.5 w-3.5" />} onClick={() => onGo('#/welcome')}>
                        Take the tour
                      </Button>
                    </>
                  }
                />
              )}
            </section>}

            {/* ── 3. NEXT UP (Scheduled Work) ── */}
            {(scheduledWork.primary || showStarterCards) && <section aria-label="Next up scheduled work" className="anim-rise" style={{ animationDelay: '100ms' }}>
              <SectionHeader title="Next Up"
                action={
                  <button
                    type="button"
                    onClick={() => onEnter('syllabus')}
                    className="text-[12px] font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                  >
                    Open Planning →
                  </button>
                }
              />
              {scheduledWork.primary ? (
                <div className="overflow-hidden rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)]">
                  <div className="p-4 bg-[var(--color-accent-soft)]/35 border-b border-[var(--color-line)]">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone="accent">Scheduled Next</Badge>
                          {primaryLate && <Badge tone="warn">{primaryLate}</Badge>}
                          {scheduledWork.primary.course && (
                            <Badge
                              tone="neutral"
                              onClick={() =>
                                onGo(`#/c/${encodeURIComponent(scheduledWork.primary!.course!)}`)
                              }
                            >
                              {scheduledWork.primary.course}
                            </Badge>
                          )}
                          {scheduledWork.primary.type === 'block' && focusMinutes(scheduledWork.primary) !== undefined && (
                            <span className="font-mono text-[11px] text-[var(--color-mute)]">
                              {focusMinutes(scheduledWork.primary)}m block
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-[15px] font-semibold text-[var(--color-ink)]">
                          {scheduledWork.primary.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="primary"
                          size="xs"
                          icon={<Play className="h-3 w-3" />}
                          onClick={() => startBoundTimer(scheduledWork.primary!)}
                        >
                          Start {focusMinutes(scheduledWork.primary) ?? 25}m Focus
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => {
                            onSelectObject?.(scheduledWork.primary!);
                            onGo(scheduledWork.primary!.url);
                          }}
                        >
                          {scheduledWork.primary.type === 'commitment' ? 'Open Commitment' : 'Open Block'}
                        </Button>
                        {scheduledWork.primary.type === 'commitment' && (
                          <Button
                            variant="ghost"
                            size="xs"
                            title="File this commitment done — off-clock work, no timer"
                            disabled={primaryBusy !== null}
                            onClick={() =>
                              primarySend(
                                'commitment.done',
                                { commitmentId: scheduledWork.primary!.id },
                                'Done',
                                'Couldn’t file it — Planning may still be starting.',
                              )
                            }
                          >
                            Mark done
                          </Button>
                        )}
                        {scheduledWork.primary.type === 'block' && (
                          <>
                            <Button
                              variant="ghost"
                              size="xs"
                              title="Push this slip to tomorrow — stays planned, not missed"
                              disabled={primaryBusy !== null}
                              onClick={() =>
                                primarySend(
                                  'block.defer',
                                  { blockId: scheduledWork.primary!.id },
                                  'Pushed to tomorrow',
                                  'Couldn’t push it — Planning may still be starting.',
                                )
                              }
                            >
                              Tomorrow
                            </Button>
                            <Button
                              variant="ghost"
                              size="xs"
                              title="Stamp this slip done — off-clock work, no timer"
                              disabled={primaryBusy !== null}
                              onClick={() =>
                                primarySend(
                                  'block.done',
                                  { blockId: scheduledWork.primary!.id },
                                  'Done',
                                  'Couldn’t mark it done — Planning may still be starting.',
                                )
                              }
                            >
                              Mark done
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {scheduledWork.queue.length > 0 && (
                    <div>
                      {scheduledWork.queue.map((item) => (
                        <ObjectRow
                          key={item.key}
                          item={item}
                          compact
                          selected={selectedObject?.key === item.key}
                          onOpen={onGo}
                          onSelectContext={onSelectObject}
                          onNotify={notify}
                          primaryActionLabel="Focus"
                          onPrimaryAction={startBoundTimer}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <EmptyState
                  compact
                  icon={<Calendar className="h-4 w-4" />}
                  title="No study blocks scheduled for today"
                  description="Schedule a task or start a timer for unscheduled work."
                  actions={
                    <>
                      <Button variant={showStarterCards ? 'secondary' : 'primary'} size="xs" onClick={() => onGo('#/p/syllabus?p=today')}>
                        Add a Study Task in Planning
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => onEnter('timer')}>
                        Open Timer
                      </Button>
                    </>
                  }
                />
              )}
            </section>}

            {/* ── 6. RECENT WORK ── */}
            {recentWork.length > 0 && <section aria-label="Recent work" className="anim-rise" style={{ animationDelay: '160ms' }}>
              <SectionHeader title="Recent Work"
                count={recentWork.length}
                action={
                  <button
                    type="button"
                    onClick={() => onGo('#/library')}
                    className="text-[12px] font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                  >
                    Browse All in Library →
                  </button>
                }
              />
                <div className="overflow-hidden rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)]">
                  {recentWork.map((item) => (
                    <ObjectRow
                      key={item.key}
                      item={item}
                      selected={selectedObject?.key === item.key}
                      onOpen={onGo}
                      onSelectContext={onSelectObject}
                      onNotify={notify}
                    />
                  ))}
                </div>
            </section>}
          </div>}

          {/* When the left side is empty, promote the always-present review
              and course sections into a balanced two-column workspace. */}
          <div className={hasLeftColumnContent
            ? 'space-y-6 lg:col-span-5'
            : 'grid grid-cols-1 gap-6 lg:col-span-12 lg:grid-cols-2'}>
            {/* ── 4. REVIEW & FOLLOW-UP ── */}
            <section aria-label="Review and follow-up" className="anim-rise" style={{ animationDelay: '80ms' }}>
              <SectionHeader title="Review Queue"
                count={reviewItems.length}
              />
              {reviewItems.length > 0 ? (
                <div className="divide-y divide-[var(--color-line)] overflow-hidden rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)]">
                  {reviewItems.map((rev) => (
                    <div
                      key={rev.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--color-sheet-hover)] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-warn)]">
                            {rev.typeLabel}
                          </span>
                          {rev.course && (
                            <Badge
                              tone="accent"
                              onClick={() => onGo(`#/c/${encodeURIComponent(rev.course!)}`)}
                            >
                              {rev.course}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-[13.5px] font-medium text-[var(--color-ink)]">
                          {rev.title}
                        </div>
                        <div className="text-[11.5px] text-[var(--color-mute)]">{rev.detail}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {rev.id.startsWith('followup:') && rev.object && (
                          <Button
                            variant="ghost"
                            size="xs"
                            title="Dismiss this follow-up — the source stays untouched"
                            onClick={() => {
                              const t = readFollowUpTasks()[rev.object!.key];
                              if (!t) {
                                notify('That follow-up record is gone.');
                                return;
                              }
                              void saveFollowUpTask({ ...t, status: 'dismissed', updatedAt: Date.now() })
                                .then(() => notify('Follow-up dismissed.'))
                                .catch(() => notify('Couldn’t dismiss it — try again.'));
                            }}
                          >
                            Dismiss
                          </Button>
                        )}
                        {rev.object && onSelectObject && (
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => onSelectObject(rev.object!)}
                            title="Show in details panel"
                          >
                            <PanelRightOpen className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          variant="primary"
                          size="xs"
                          disabled={rev.inlineCheck && !!checkingRoutine}
                          onClick={() => {
                            if (rev.inlineCheck && rev.object) {
                              if (rev.object.data?.measure === 'check') void checkIn(rev.object);
                              else { setAmountError(''); setAmountRoutine(rev.object); }
                              return;
                            }
                            if (rev.object) onSelectObject?.(rev.object);
                            onGo(rev.url);
                          }}
                        >
                          {rev.actionLabel}{rev.inlineCheck ? '' : ' →'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  compact
                  icon={<Layers className="h-4 w-4" />}
                  title="No cards or reviews due right now"
                  description="Create flashcards from your notes, add practice problems, or log today's attendance routines."
                  actions={
                    <>
                      <Button variant="secondary" size="xs" onClick={() => onEnter('flashcards')}>
                        Open Flashcards
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => onEnter('proof')}>
                        Open Calculations
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => onEnter('rhythm')}>
                        Open Attendance
                      </Button>
                    </>
                  }
                />
              )}
            </section>

            {/* ── 5. COURSE OVERVIEW ── */}
            <section aria-label="Course overview" className="anim-rise" style={{ animationDelay: '140ms' }}>
              <SectionHeader title="Course Overview"
                count={courseGroups.length}
                action={
                  <button
                    type="button"
                    onClick={() => onGo('#/courses')}
                    className="text-[12px] font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                  >
                    All Courses →
                  </button>
                }
              />
              {courseGroups.length > 0 ? (
                <div className="divide-y divide-[var(--color-line)] overflow-hidden rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)]">
                  {courseGroups.map((cg) => {
                    const summaryParts: string[] = [];
                    if (cg.tasks > 0) summaryParts.push(`${cg.tasks} open task${cg.tasks === 1 ? '' : 's'}`);
                    if (cg.dueCards > 0) summaryParts.push(`${cg.dueCards} card${cg.dueCards === 1 ? '' : 's'} due`);
                    if (cg.materials > 0) summaryParts.push(`${cg.materials} note${cg.materials === 1 ? '' : 's'}`);
                    if (cg.problems > 0) summaryParts.push(`${cg.problems} problem${cg.problems === 1 ? '' : 's'}`);
                    if (cg.latestGrade) {
                      summaryParts.push(
                        `Latest: ${cg.latestGrade.title}${cg.latestGrade.pct != null ? ` (${cg.latestGrade.pct}%)` : ''}`,
                      );
                    }

                    return (
                      <div
                        key={cg.key}
                        className="p-3.5 hover:bg-[var(--color-sheet-hover)] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onGo(`#/c/${encodeURIComponent(cg.code)}`)}
                            className="min-w-0 flex-1 text-left cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[12px] font-semibold uppercase tracking-wider text-[var(--color-accent)] group-hover:underline">
                                {cg.code}
                              </span>
                              {cg.name && (
                                <span className="truncate text-[13px] font-medium text-[var(--color-ink)]">
                                  {cg.name}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-[11.5px] text-[var(--color-mute)]">
                              {summaryParts.length > 0
                                ? summaryParts.join(' · ')
                                : 'Registered course workspace'}
                            </p>
                            {cg.nextItem && (
                              <div className="mt-1.5 text-[11.5px] text-[var(--color-ink)] truncate">
                                <span className="font-mono text-[10px] uppercase text-[var(--color-faint)] mr-1.5">
                                  Next:
                                </span>
                                {cg.nextItem.title}
                              </div>
                            )}
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() => onGo(`#/c/${encodeURIComponent(cg.code)}`)}
                            >
                              Workspace →
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  compact
                  icon={<BookOpen className="h-4 w-4" />}
                  title="No courses filed yet"
                  description="Add your semester courses in Planning to group notes, decks, problems, and assessments under dedicated course workspaces."
                  actions={
                    <>
                      <Button variant={showStarterCards ? 'secondary' : 'primary'} size="xs" onClick={() => onEnter('syllabus')}>
                        Add Courses in Planning
                      </Button>
                      <Button variant="secondary" size="xs" onClick={() => onGo('#/c/unfiled')}>
                        View Unfiled Items
                      </Button>
                      {/* first-run affordance — the demo pack lands a real
                          semester through the same stores; removable in one
                          pass from Settings → Sample semester */}
                      {!isDemoLoaded() && (
                        <Button variant="ghost" size="xs" icon={<Sparkles className="h-3.5 w-3.5" />} onClick={loadSampleSemester}>
                          Or load a sample semester
                        </Button>
                      )}
                    </>
                  }
                />
              )}
            </section>

            {/* ── This Week — session minutes by day (only when any logged) ── */}
            {weekStrip && (
              <section className={hasLeftColumnContent ? 'anim-rise' : 'anim-rise lg:col-span-2'} style={{ animationDelay: '200ms' }} aria-label="Minutes logged this week">
                <SectionHeader
                  title="This Week"
                  action={
                    <span className="font-mono text-[10px] text-[var(--color-faint)]">
                      {weekStrip.total >= 60
                        ? `${Math.floor(weekStrip.total / 60)}h${weekStrip.total % 60 ? ` ${weekStrip.total % 60}m` : ''} logged`
                        : `${weekStrip.total}m logged`}
                    </span>
                  }
                />
                <button
                  type="button"
                  onClick={() => onGo('#/p/timer?p=stats')}
                  title="Open the session ledger"
                  aria-label={`Session minutes this week, ${
                    weekStrip.total >= 60
                      ? `${Math.floor(weekStrip.total / 60)}h${weekStrip.total % 60 ? ` ${weekStrip.total % 60}m` : ''}`
                      : `${weekStrip.total}m`
                  } logged — open the Timer ledger`}
                  className="flex w-full cursor-pointer items-end gap-1.5 rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)] px-3.5 pb-2 pt-3 text-left hover:border-[var(--color-line-2)]"
                >
                  {weekStrip.days.map((d, i) => (
                    <span key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                      <span
                        className="w-full max-w-[18px] rounded-[2px] bg-[var(--color-accent)] transition-all"
                        style={{
                          height: `${Math.max(2, Math.round((d.mins / weekStrip.max) * 28))}px`,
                          opacity: d.mins ? (d.today ? 1 : 0.45) : 0.15,
                        }}
                      />
                      <span
                        className={`font-mono text-[9px] uppercase ${
                          d.today ? 'font-bold text-[var(--color-accent)]' : 'text-[var(--color-faint)]'
                        }`}
                      >
                        {d.label}
                      </span>
                    </span>
                  ))}
                </button>
              </section>
            )}

            {/* ── Recent Activity Stream (only when real activity exists) ── */}
            {(() => {
              const visible = feed.filter((f) => matchesCourseFilter(f.course));
              return visible.length > 0 && (
              <section className={hasLeftColumnContent ? 'anim-rise' : 'anim-rise lg:col-span-2'} style={{ animationDelay: '220ms' }} aria-label="Recent workspace activity">
                <SectionHeader title="Recent Activity" />
                <div className="divide-y divide-[var(--color-line)] overflow-hidden rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)]">
                  {visible.slice(0, feedExpanded ? 30 : 5).map((f, idx) => (
                    <button
                      key={`${f.at}:${f.app}:${idx}`}
                      type="button"
                      onClick={() => (f.url ? onGo(f.url) : onEnter(f.app))}
                      className="flex w-full items-baseline justify-between gap-2 px-3.5 py-2 text-left text-[12px] hover:bg-[var(--color-sheet-hover)] cursor-pointer"
                    >
                      <span className="w-24 shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-accent)] truncate">
                        {PLACE_MAP[f.app]?.label || f.app}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[var(--color-ink)]">{f.text}</span>
                      {f.course && <Badge tone="neutral">{f.course}</Badge>}
                      <span className="shrink-0 font-mono text-[10px] text-[var(--color-faint)]">
                        {formatRelativeTime(f.at)}
                      </span>
                    </button>
                  ))}
                  {visible.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setFeedExpanded((x) => !x)}
                      className="w-full px-3.5 py-1.5 text-left font-mono text-[10px] uppercase tracking-wider text-[var(--color-faint)] hover:text-[var(--color-accent)] hover:bg-[var(--color-sheet-hover)] cursor-pointer"
                    >
                      {feedExpanded ? 'Show less' : `Show ${visible.length - 5} more updates`}
                    </button>
                  )}
                </div>
              </section>
              );
            })()}
          </div>
        </div>

        {/* ── 7. SPECIALIZED TOOLS DIRECTORY STRIP (Compact, functional names first) ── */}
        <section aria-label="Workspace tools" className="anim-rise pt-2 border-t border-[var(--color-line)]" style={{ animationDelay: '260ms' }}>
          <SectionHeader title="Tools" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PLACES.map((p) => {
              const pres = presences[p.id];
              const stale = isStale(pres);
              const liveLines = !stale && pres?.summary ? p.today(pres.summary) : [];
              const waiting = intakes?.[p.id];
              const isWarm = mounted.includes(p.id);

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onEnter(p.id)}
                  title={`${p.app} — ${p.tagline}`}
                  className="place-card group flex flex-col justify-between rounded-[8px] border border-[var(--color-line)] bg-[var(--color-sheet)] p-4 text-left hover:border-[var(--color-accent)] hover:bg-[var(--color-sheet-hover)] cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="h-5 w-5 shrink-0 text-[var(--color-accent)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                          {p.glyph}
                        </span>
                        <span className="text-[17px] font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-accent)] truncate">
                          {p.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {waiting && waiting.count > 0 && (
                          <Badge tone={waiting.stuck ? 'bad' : 'warn'}>
                            {waiting.count} queued
                          </Badge>
                        )}
                        {isWarm && (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]"
                            title="Active in memory"
                          />
                        )}
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--color-faint)] group-hover:text-[var(--color-accent)]" />
                      </div>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--color-faint)]">
                      {p.app === p.place ? p.app : p.app + ' · ' + p.place}
                    </div>
                    <p className="mt-1.5 text-[13px] leading-normal text-[var(--color-mute)]">
                      {liveLines.length > 0 ? liveLines[0].text : p.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
