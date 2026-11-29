/* The eight places of the terrain. Each keeps its own app's design inside;
   the shell gives every place one shared identity: a place name, a hand-drawn
   glyph, and a live line from the hub. */
import type { ReactNode } from 'react';

export interface TodayItem {
  text: string;
  live?: boolean;
}

export interface Place {
  id: string;
  label: string;      // prominent functional name — "Planning"
  place: string;      // secondary literary name — "the Folio"
  app: string;        // module name — "Syllabus"
  shortDesc: string;  // concise workstation description
  tagline: string;
  glyph: ReactNode;
  today: (summary: any) => TodayItem[];
}

const S = {
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const PLACES: Place[] = [
  {
    id: 'boxed',
    label: 'Daily Board',
    place: 'Boxed',
    app: 'Boxed',
    shortDesc: 'Dump it all, pick what matters, and time-box the work',
    tagline: 'Capture everything, choose what matters, and give it a place in the day.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <rect x="4.5" y="5" width="23" height="22" rx="1.5" />
        <path d="M4.5 12h23M4.5 19h10M18 15.5h9.5M18 19h9.5M18 22.5h9.5" />
        <circle cx="8" cy="8.5" r=".7" fill="currentColor" />
        <circle cx="8" cy="15.5" r=".7" fill="currentColor" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.top) items.push({ text: `${s.top} priority item${s.top === 1 ? '' : 's'}` });
      if (s?.scheduled) items.push({ text: `${s.scheduled} block${s.scheduled === 1 ? '' : 's'} planned` });
      if (s?.active) items.push({ text: `Now: ${s.active}`, live: true });
      return items;
    },
  },
  {
    id: 'syllabus',
    label: 'Planning',
    place: 'the Folio',
    app: 'Syllabus',
    shortDesc: 'Courses, commitments, and daily work blocks',
    tagline: 'Course schedule, commitments, and prioritized daily work blocks.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <rect x="7" y="4" width="18" height="24" rx="1.5" />
        <path d="M11 4v24" />
        <path d="M15 10h7M15 14h7M15 18h5" />
        <path d="M7 8h3M7 24h3" strokeDasharray="1.5 2" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.overdue) items.push({ text: `${s.overdue} overdue commitment${s.overdue === 1 ? '' : 's'}` });
      if (s?.slips) items.push({ text: `${s.slips} block${s.slips === 1 ? '' : 's'} scheduled today` });
      if (s?.top) items.push({ text: `Next: ${s.top}` });
      return items;
    },
  },
  {
    id: 'rhythm',
    label: 'Attendance',
    place: 'the Register',
    app: 'Rhythm',
    shortDesc: 'Habits, weekly routines, and study cadence',
    tagline: 'Weekly routines, attendance logs, and study consistency.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <rect x="5" y="6" width="22" height="20" rx="1.5" />
        <path d="M5 12h22M5 18h22M13 6v20M20 6v20" />
        <path d="M8 9.2l1 1 1.8-2" strokeWidth={1.4} />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.marked != null && s?.total != null && s.total > 0) {
        items.push({ text: `${s.marked} of ${s.total} routines logged today` });
      }
      if (s?.pending) items.push({ text: `${s.pending} routine${s.pending === 1 ? '' : 's'} due today`, live: true });
      return items;
    },
  },
  {
    id: 'flashcards',
    label: 'Flashcards',
    place: 'the Cardfile',
    app: 'Flashcards',
    shortDesc: 'Decks, active recall, quizzes, and writing drills',
    tagline: 'Decks, spaced review, multiple-choice quizzes, and written recall.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <rect x="6" y="9" width="20" height="14" rx="1.5" transform="rotate(-4 16 16)" />
        <rect x="6" y="7" width="20" height="14" rx="1.5" transform="rotate(3 16 14)" />
        <path d="M10 13h12M10 17h8" transform="rotate(3 16 14)" />
        <path d="M9 25h14" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.due) items.push({ text: `${s.due} card${s.due === 1 ? '' : 's'} due for review` });
      if (s?.decks) items.push({ text: `${s.decks} deck${s.decks === 1 ? '' : 's'} in library` });
      return items;
    },
  },
  {
    id: 'ink',
    label: 'Notes',
    place: 'the Desk',
    app: 'Ink',
    shortDesc: 'Long-form writing, linked notes, and daily pages',
    tagline: 'Long-form writing desk with wiki-links, folders, and focus prose.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <path d="M20 5l7 7-13 13-3 1 1-3L20 5z" />
        <path d="M18 7l7 7" />
        <path d="M5 27h9" />
        <path d="M14 25c-1.5-2 .5-4 2.5-3" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.open) items.push({ text: `Active note: ${s.open}` });
      if (s?.todayWords) items.push({ text: `${s.todayWords} words written today` });
      if (s?.notes) items.push({ text: `${s.notes} note${s.notes === 1 ? '' : 's'} saved` });
      return items;
    },
  },
  {
    id: 'margin',
    label: 'Study Materials',
    place: 'the Margin',
    app: 'Margin',
    shortDesc: 'Store and organize recordings, documents, and class files',
    tagline: 'Your shelf for class materials — recordings, imports, and handouts filed by course. Write in Notes.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <path d="M8 4v24" />
        <path d="M13 8h11M13 12h8M13 16h11M13 20h6" />
        <path d="M24 24c1.5 0 2.5-1 2.5-2.5" />
        <circle cx="26.5" cy="24.5" r="0.8" fill="currentColor" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.last) items.push({ text: `Recent material: ${s.last}` });
      if (s?.notes) items.push({ text: `${s.notes} study document${s.notes === 1 ? '' : 's'}` });
      return items;
    },
  },
  {
    id: 'gradestack',
    label: 'Assessments',
    place: 'the Practice Book',
    app: 'GradeStack',
    shortDesc: 'Take practice tests, scan sheets, and review misses',
    tagline: 'Digital assessments, answer-sheet scanning, and personal score review.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <rect x="7" y="4" width="18" height="24" rx="1.5" />
        <circle cx="12" cy="10" r="1.4" /><circle cx="16" cy="10" r="1.4" /><circle cx="20" cy="10" r="1.4" />
        <circle cx="12" cy="15" r="1.4" /><circle cx="16" cy="15" r="1.4" fill="currentColor" /><circle cx="20" cy="15" r="1.4" />
        <circle cx="12" cy="20" r="1.4" /><circle cx="16" cy="20" r="1.4" /><circle cx="20" cy="20" r="1.4" />
        <path d="M10 25h12" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.lastMark?.name) {
        items.push({ text: `Latest: ${s.lastMark.name}${s.lastMark.pct != null ? ` (${Math.round(s.lastMark.pct)}%)` : ''}` });
      }
      if (s?.assessments) items.push({ text: `${s.assessments} assessment${s.assessments === 1 ? '' : 's'}` });
      return items;
    },
  },
  {
    id: 'timer',
    label: 'Timer',
    place: 'the Instruments',
    app: 'Timer',
    shortDesc: 'Focus sessions, intervals, stopwatch, and time logs',
    tagline: 'Focus countdowns, interval routes, stopwatch, and session ledger.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <rect x="5" y="8" width="22" height="16" rx="2" />
        <path d="M16 8v16" />
        <path d="M5 16h22" strokeDasharray="1.5 2.2" />
        <path d="M9 12l3 0M20 20l3 0" />
        <circle cx="16" cy="16" r="1" fill="currentColor" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.running?.label) {
        items.push({
          text: `${s.running.label}${s.running.endsInMin != null ? ` · ${s.running.endsInMin}m left` : ''}`,
          live: true,
        });
      }
      if (s?.todayMin) items.push({ text: `${s.todayMin}m logged today` });
      return items;
    },
  },
  {
    id: 'proof',
    label: 'Calculations',
    place: 'the Workbench',
    app: 'Proof',
    shortDesc: 'Step-by-step math problems, proofs, and an error log',
    tagline: 'Math problem sets, step-by-step derivations, and error review.',
    glyph: (
      <svg viewBox="0 0 32 32" {...S}>
        <path d="M11 7h10l-7 8 7 10H11" />
        <path d="M8 27h16" />
        <path d="M22 5l4-1-1 4" strokeDasharray="1.5 2" />
      </svg>
    ),
    today: (s) => {
      const items: TodayItem[] = [];
      if (s?.due) items.push({ text: `${s.due} problem${s.due === 1 ? '' : 's'} due for review` });
      if (s?.attempts) items.push({ text: `${s.attempts} attempt${s.attempts === 1 ? '' : 's'} recorded` });
      return items;
    },
  },
];

export const PLACE_MAP: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));

/** Human-friendly functional label for an entity type */
export const ENTITY_TYPE_LABELS: Record<string, string> = {
  course: 'Course',
  term: 'Term',
  assignment: 'Assignment',
  source: 'Source',
  note: 'Note',
  card: 'Flashcard',
  deck: 'Deck',
  quiz: 'Quiz',
  problem: 'Problem',
  attempt: 'Attempt',
  session: 'Focus Session',
  goal: 'Goal',
  grade: 'Grade',
  routine: 'Routine',
  experiment: 'Experiment',
  assessment: 'Assessment',
  block: 'Work Block',
  commitment: 'Commitment',
  link: 'Link',
  event: 'Activity',
  scan: 'Scanned Sheet',
  entry: 'Attendance Log',
  followup: 'Follow-up',
};

export function formatEntityType(type?: string): string {
  if (!type) return 'Item';
  return ENTITY_TYPE_LABELS[type.toLowerCase()] || (type.charAt(0).toUpperCase() + type.slice(1));
}

