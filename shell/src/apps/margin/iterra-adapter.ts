/* iterra adapter — margin's one door to the canonical store.
   Contract: docs/ADAPTER.md.

   What this does:
   • publishes 'note' entities (sub = first line of content) plus 'deck' and
     'quiz' entities from the IndexedDB study layer — diff-aware, riding the
     ambient publish tick in iterra.ts so writes stay incremental
   • answers 'note.create' intakes — a new note seeded from the sending
     entity, deep-linkable and opened in the editor
   • emits 'note.created' when a genuinely new note appears (textless —
     the feed row stays with the legacy feed() call in iterra.ts) */

import type { Deck, Note, Quiz } from './types';
import { getAllDecks, getAllNotes, getAllQuizzes, saveNote } from './services/storageService';
import { marginNotes, onMarginSnapshot } from './iterra';
export { createSupabaseSyncAdapter, syncAuthAction, syncIdentityMatches, watchItterraSync } from '../../integration/supabaseSync';

/* ── pure helpers (contract-tested) ─────────────────────────────────────── */

/** First readable line of a note's content — the store entity's `sub`. */
export function firstLine(content: string | undefined): string | undefined {
  const text = (content ?? '')
    .replace(/<[^>]+>/g, ' ')          // html
    .replace(/[#>*_`~\-[\]()!]/g, ' ') // markdown affordances
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return undefined;
  return text.length > 80 ? text.slice(0, 79) + '…' : text;
}

export function noteEntity(n: Note, opts: { course?: string; courseId?: string } = {}): Record<string, unknown> {
  return {
    app: 'margin',
    type: 'note',
    id: n.id,
    title: n.title || 'untitled',
    sub: firstLine(n.content),
    ...(opts.course ? { course: opts.course } : {}),
    ...(opts.courseId ? { courseId: opts.courseId } : {}),
    url: `/apps/margin/?note=${n.id}`,
    data: { updated: n.lastAccessed ?? n.date, noteType: n.type, tags: n.tags },
  };
}

export function deckEntity(d: Deck, opts: { course?: string; courseId?: string } = {}): Record<string, unknown> {
  return {
    app: 'margin',
    type: 'deck',
    id: d.id,
    title: d.title || 'untitled deck',
    sub: `${d.cards?.length ?? 0} cards`,
    ...(opts.course ? { course: opts.course } : {}),
    ...(opts.courseId ? { courseId: opts.courseId } : {}),
    url: `/apps/margin/?deck=${d.id}`,
    data: { cards: d.cards?.length ?? 0, updated: d.createdAt, sourceNoteId: d.sourceNoteId },
  };
}

export function quizEntity(q: Quiz, opts: { course?: string; courseId?: string } = {}): Record<string, unknown> {
  return {
    app: 'margin',
    type: 'quiz',
    id: q.id,
    title: q.title || 'untitled quiz',
    sub: `${q.questions?.length ?? 0} questions`,
    ...(opts.course ? { course: opts.course } : {}),
    ...(opts.courseId ? { courseId: opts.courseId } : {}),
    url: `/apps/margin/?quiz=${q.id}`,
    data: { questions: q.questions?.length ?? 0, attempts: q.attempts?.length ?? 0, updated: q.createdAt, sourceNoteId: q.sourceNoteId },
  };
}

/** A note seeded by a note.create intake — margin's own Note shape. */
export function intakeNote(rec: { id?: string; from?: string; entity?: any; payload?: any }): Note {
  const title = rec?.entity?.title || `From ${rec?.from ?? 'the terrain'}`;
  const text = typeof rec?.payload?.text === 'string' ? rec.payload.text.trim() : '';
  const stamp = new Date();
  return {
    id: `intake-${rec?.id ?? stamp.getTime()}`,
    title,
    date: stamp.toLocaleDateString(),
    content: `# ${title}${text ? `\n\n${text}` : ''}`,
    transcript: text,
    type: 'TEXT',
    tags: rec?.from ? [rec.from] : [],
    lastAccessed: stamp.toISOString(),
  };
}

/** note.append's write — markdown text lands on the note's content, the
    access stamp moves so the card index re-sorts it as just-touched. */
export function appendToNote(n: Note, text: string): Note {
  return {
    ...n,
    content: `${n.content || ''}\n\n${text}`.trim(),
    lastAccessed: new Date().toISOString(),
  };
}

/** Pick the note a note.append aims at: exact id first (payload.noteId or a
    note entity), then a case-insensitive title match. Undefined on a miss. */
export function findNoteForAppend(
  notes: Note[],
  rec: { entity?: any; payload?: any },
): Note | undefined {
  const p = rec?.payload ?? {};
  const rid = typeof p.noteId === 'string' ? p.noteId
    : rec?.entity?.type === 'note' && typeof rec.entity.id === 'string' ? rec.entity.id : '';
  if (rid) {
    const hit = notes.find((x) => x.id === rid);
    if (hit) return hit;
  }
  const want = String(p.title ?? rec?.entity?.title ?? '').trim().toLowerCase();
  if (want) return notes.find((x) => (x.title || '').toLowerCase() === want);
  return undefined;
}

/* ── registered adapter ─────────────────────────────────────────────────── */

let registered = false;

export function registerAdapter() {
  if (registered) return;
  const it = window.iterra;
  if (!it?.adapter || !it?.store) return;
  // Preserve the narrowed store reference inside the async snapshot callback.
  const store = it.store;
  registered = true;

  const courseKeyCache = new Map<string, Promise<string | null>>();
  const canonicalCourseKey = (label?: string): Promise<string | null> => {
    const c = (label ?? '').trim();
    if (!c || !it.courses?.byCode) return Promise.resolve(null);
    if (!courseKeyCache.has(c)) {
      courseKeyCache.set(
        c,
        Promise.resolve(it.courses.byCode(c))
          .then((e: any) => e?.key ?? null)
          .catch(() => null),
      );
    }
    return courseKeyCache.get(c)!;
  };
  /* a note's course: structured binding first, then tag inference */
  const courseForNote = async (n: Note): Promise<{ course?: string; courseId?: string }> => {
    if (n.courseId) return { course: n.course, courseId: n.courseId };
    for (const tag of n.tags ?? []) {
      const key = await canonicalCourseKey(tag);
      if (key) return { course: tag, courseId: key };
    }
    return {};
  };

  /* published snapshots — an entity is only put when its wire shape moved */
  const published = new Map<string, string>();
  /* keys whose last put failed/quarantined, keyed to their rejected wire
     shape — retried when the shape changes, never in a hot loop */
  const failedPublishes = new Map<string, string>();
  let chain: Promise<void> = Promise.resolve();
  const drain = () => {
    chain = chain.then(async () => {
      const notes = marginNotes();
      const [decks, quizzes] = await Promise.all([
        getAllDecks().catch(() => [] as Deck[]),
        getAllQuizzes().catch(() => [] as Quiz[]),
      ]);
      const wanted = new Map<string, { ent: Record<string, unknown> | null; key: string }>();
      for (const n of notes) {
        const key = `margin:note:${n.id}`;
        const { course, courseId } = await courseForNote(n);
        const ent = noteEntity(n, { course, courseId });
        wanted.set(key, { ent, key });
      }
      for (const d of decks) {
        const key = `margin:deck:${d.id}`;
        wanted.set(key, { ent: deckEntity(d), key });
      }
      for (const q of quizzes) {
        const key = `margin:quiz:${q.id}`;
        wanted.set(key, { ent: quizEntity(q), key });
      }
      /* Only mark a key published once the store actually takes it —
         marking first meant a failed/quarantined write was silently never
         retried. `failedPublishes` pins the rejected wire shape so a
         permanently-bad entity doesn't retry every tick, while a CHANGED
         shape still gets its second chance. */
      for (const [key, { ent }] of wanted) {
        if (!ent) continue;
        const j = JSON.stringify(ent);
        if (published.get(key) !== j && failedPublishes.get(key) !== j) {
          const r = await store.put(ent).catch(() => null);
          if (r && r.ok !== false) {
            published.set(key, j);
            failedPublishes.delete(key);
          } else {
            failedPublishes.set(key, j);
          }
        }
      }
      /* a failed wire shape whose entity is gone must be forgotten — a
         later re-create with identical content should get a fresh attempt */
      for (const key of [...failedPublishes.keys()]) {
        if (!wanted.has(key)) failedPublishes.delete(key);
      }
      for (const key of [...published.keys()]) {
        if (!wanted.has(key)) {
          /* same contract on the way out: drop the marker only once the
             local remove lands — the remote remove is queued/retried by the
             hub's outbound queue either way */
          const ok = await store.remove(key).then(() => true).catch(() => false);
          if (ok) published.delete(key);
        }
      }
      /* emits — a note id the diff has never seen is 'note.created' news */
      if (it.events?.emit && seenNoteIds) {
        for (const n of notes) {
          if (!seenNoteIds.has(n.id)) {
            it.events.emit('note.created', {
              noteId: n.id,
              title: n.title || 'untitled',
              url: `/apps/margin/?note=${n.id}`,
            }).catch(() => {});
          }
        }
      }
      seenNoteIds = new Set(notes.map((n) => n.id));
    }).catch(() => {});
  };
  let seenNoteIds: Set<string> | null = null;

  onMarginSnapshot(drain);
  drain();

  it.adapter({
    name: 'margin',
    title: 'Margin',
    /* same shape the bridge registered — {notes, last} for the rail */
    summary: () => {
      const notes = marginNotes();
      if (!notes.length) return { notes: 0 };
      const last = [...notes].sort(
        (a, b) => new Date(b.lastAccessed || 0).getTime() - new Date(a.lastAccessed || 0).getTime(),
      )[0];
      return { notes: notes.length, last: last?.title || undefined };
    },
    intakes: {
      /* {entity,payload:{text?}} → a new note seeded from the entity; the App
         opens it via the margin:intake-note CustomEvent. */
      'note.create': async (rec: any) => {
        const note = intakeNote(rec);
        /* the sent entity's course binding follows the note into the
           dossier — a bare course entity IS the course (key is canonical).
           A code-only entity (the agent sends `course` but no `courseId`)
           resolves through the course registry so the binding is not lost. */
        let entCourseId = rec?.entity?.type === 'course'
          ? rec.entity.courseId ?? rec.entity.key ?? rec.entity.id
          : rec?.entity?.courseId;
        const entCourse = rec?.entity?.course ?? (rec?.entity?.type === 'course' ? rec?.entity?.title : undefined);
        if (typeof entCourseId !== 'string' && typeof entCourse === 'string' && entCourse.trim() && it.courses?.byCode) {
          try {
            const resolved = await Promise.resolve(it.courses.byCode(entCourse.trim()));
            if (resolved?.key) entCourseId = String(resolved.key);
          } catch { /* unresolved code keeps the label only */ }
        }
        if (typeof entCourseId === 'string') {
          note.courseId = entCourseId;
          note.course = entCourse;
        } else if (typeof entCourse === 'string' && entCourse.trim()) {
          note.course = entCourse.trim();
        }
        await saveNote(note);
        /* provenance edge: the note was derived FROM the sent entity —
           dossiers and search read links, not the title prefix */
        const srcKey = typeof rec?.entity?.key === 'string' ? rec.entity.key : null;
        if (srcKey) {
          try { await (window as any).iterra?.links?.add(`margin:note:${note.id}`, srcKey, 'derivedFrom'); } catch { /* best effort */ }
        }
        try {
          window.dispatchEvent(new CustomEvent('margin:intake-note', { detail: note }));
        } catch { /* the note is persisted; the view refresh is best-effort */ }
        return { url: `/apps/margin/?note=${note.id}` };
      },
      /* {noteId?|title?, text} → append markdown onto an existing note — the
         agent's "add this to my lecture notes" path. The adapter write is
         durable; the 'margin:note-updated' event lets the mounted App fold
         it into state (and snapshot a version). */
      'note.append': async (rec: any) => {
        const p = rec?.payload ?? {};
        const text = typeof p.text === 'string' ? p.text.trim() : '';
        if (!text) return { url: null, toast: 'note.append needs text' };
        const notes = await getAllNotes().catch(() => [] as Note[]);
        const n = findNoteForAppend(notes, rec);
        if (!n) return { url: null, toast: 'that note no longer exists' };
        const updated = appendToNote(n, text);
        await saveNote(updated);
        try {
          window.dispatchEvent(new CustomEvent('margin:note-updated', { detail: updated }));
        } catch { /* persisted either way — the view refresh is best-effort */ }
        return {
          url: `/apps/margin/?note=${updated.id}`,
          navigate: false,
          toast: `Added to “${updated.title || 'the note'}”`,
        };
      },
    },
    wake: () => { drain(); },
  });

}

/* iterra.ts side-imports this module, and this module imports back from
   iterra.ts — a cycle. Module-eval order puts US first, so registerAdapter
   must not run at eval time: onMarginSnapshot touches iterra.ts module
   state (its listener Set) before that body has evaluated — a TDZ crash
   that took the whole app down. A microtask runs after the graph settles. */
if (typeof window !== 'undefined') queueMicrotask(registerAdapter);
