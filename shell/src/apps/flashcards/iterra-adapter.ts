// @ts-nocheck — faithful port of apps/flashcards/iterra-adapter.js
/* iterra adapter — Flashcards (workflow A tail + retest target).
   Publishes each deck as {type:'deck'} and each card as a light
   {type:'card'} entity, emits 'card.reviewed' on status transitions and
   forwards the same beat to rhythm ('log.activity'). Handles the
   'cards.create' + 'problem.retest' intakes: find-or-create a deck,
   append the sent cards due-now (status 'new'), link retest cards back
   to the entity they came from.
   This file loads BEFORE app.js — every touch of app internals goes
   through lazy lookups so standalone and any load order keep working. */
export function wireFlashcardsAdapter() {

  const hub = () => (typeof window !== 'undefined' ? window.iterra : undefined);

  /* ── lazy reach into app.js globals ─────────────────────────────────
     const bindings (state) live in the shared global lexical env — they
     resolve inside function bodies once app.js has evaluated. typeof on
     an undeclared/TDZ name throws, so probe inside try/catch. */
  function model() {
    try { const s = (window as any).__fcApp?.state; if (s && s.decks) return s; } catch {}
    return null;
  }
  const fn = (n) => (typeof window !== 'undefined' && typeof (window as any).__fcApp?.[n] === 'function' ? (window as any).__fcApp[n] : null);

  let appReady = null;
  function whenApp() {
    if (appReady) return appReady;
    appReady = new Promise((res) => {
      let n = 0;
      const tick = () => {
        const s = model();
        if (s) return res(s);
        if (++n > 240) return res(null);
        setTimeout(tick, 25);
      };
      tick();
    });
    return appReady;
  }

  /* ── pure helpers (contract-tested) ─────────────────────────────── */

  const normLite = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  function deckUrl(d) { return '/apps/flashcards/?deck=' + encodeURIComponent(d.id); }

  function deckEntity(d, bound) {
    bound = bound || {};
    return {
      app: 'flashcards', type: 'deck', id: d.id,
      courseId: bound.courseId ?? d.courseId,
      course: bound.course ?? d.course,
      title: d.title,
      sub: `${d.cards.filter((c) => c.status !== 'mastered').length} due`,
      url: deckUrl(d),
      createdAt: d.createdAt,
      data: {
        count: d.cards.length,
        due: d.cards.filter((c) => c.status !== 'mastered').length,
      },
    };
  }

  function cardEntity(c, d, bound) {
    bound = bound || {};
    return {
      app: 'flashcards', type: 'card', id: c.id,
      courseId: bound.courseId ?? d.courseId,
      course: bound.course ?? d.course,
      title: String(c.q || '').slice(0, 160),
      sub: String(c.a || '').slice(0, 200),
      url: deckUrl(d),
      createdAt: d.createdAt,
      data: {
        deckId: d.id,
        status: c.status,
        /* the deck model schedules by status, not timestamps:
           0 = due now, null = mastered (not due) */
        dueAt: c.status === 'mastered' ? null : 0,
      },
    };
  }

  /* deterministic field signature — used to skip redundant puts and to
     compare against entities already in the store at boot */
  function sig(e) {
    return JSON.stringify([e.app, e.type, e.id, e.courseId, e.course, e.topic,
      e.title, e.sub, e.url, e.data, e.createdAt]);
  }

  /* intake payload → clean card list (keeps {q,a,ex}, drops unusable) */
  function intakeCards(payload) {
    const raw = payload && Array.isArray(payload.cards) ? payload.cards : [];
    return raw
      .map((c) => ({
        q: String((c && c.q) ?? '').trim(),
        a: String((c && c.a) ?? '').trim(),
        ex: String((c && c.ex) ?? '').trim(),
      }))
      .filter((c) => c.q && c.a);
  }

  /* ── course binding ─────────────────────────────────────────────── */

  async function boundCourse(courseId, course) {
    const it = hub();
    if (!it?.courses) return { courseId, course };
    try {
      const ref = courseId ? { courseId } : course;
      if (!ref) return {};
      const c = await it.courses.resolve(ref);
      return {
        courseId: (c && c.key) || courseId,
        course: (c && (c.data && c.data.code || c.course)) || (c && c.id) || course,
      };
    } catch { return { courseId, course }; }
  }

  /* ── mirror: local cardfile store → canonical entities ──────────── */

  const shadow = new Map();   // entity key -> sig of last published entity
  const lastStatus = new Map(); // card id -> last published status
  /* key -> sig of a put the store rejected — a permanently-bad shape must
     not retry every mirror pass, but a CHANGED shape earns a fresh attempt
     (the margin adapter's contract). */
  const failedPublishes = new Map();
  let mirroring = false;
  let mirrorQueued = false;

  async function putIfChanged(ent) {
    const key = `${ent.app}:${ent.type}:${ent.id}`;
    const s = sig(ent);
    /* mark published only after the store takes it — a rejected put whose
       marker had already moved was silently never retried */
    if (shadow.get(key) === s || failedPublishes.get(key) === s) return false;
    try {
      const r = await hub().store.put(ent);
      if (r && r.ok === false) { failedPublishes.set(key, s); return false; }
      shadow.set(key, s);
      failedPublishes.delete(key);
      return true;
    } catch { failedPublishes.set(key, s); return false; }
  }

  async function reviewed(c, d, bound) {
    const it = hub();
    if (!it) return;
    const url = deckUrl(d);
    try {
      it.events?.emit('card.reviewed', {
        cardId: c.id, deckId: d.id,
        courseId: bound.courseId, course: bound.course,
        text: `card reviewed — ${d.title}`, url,
      });
    } catch {}
    /* workflow A tail — rhythm keeps the activity register */
    try {
      await it.send?.({
        to: 'rhythm', action: 'log.activity',
        payload: {
          kind: 'card.reviewed',
          courseId: bound.courseId,
          course: bound.course,
          label: 'card review · ' + d.title,
        },
      });
    } catch {}
  }

  async function mirror() {
    const it = hub();
    const s = model();
    if (!it?.store || !s) return;
    if (mirroring) { mirrorQueued = true; return; }
    mirroring = true;
    try {
      const live = new Set();
      for (const d of Object.values(s.decks)) {
        if (!d || !d.id || !Array.isArray(d.cards)) continue;
        const bound = await boundCourse(d.courseId, d.course);
        live.add('flashcards:deck:' + d.id);
        await putIfChanged(deckEntity(d, bound));
        for (const c of d.cards) {
          if (!c || !c.id) continue;
          live.add('flashcards:card:' + c.id);
          const prev = lastStatus.get(c.id);
          const wrote = await putIfChanged(cardEntity(c, d, bound));
          /* a review = status left 'new' — transitions to 'new' (resets)
             don't count */
          if (prev && prev !== c.status && c.status !== 'new') {
            await reviewed(c, d, bound);
          }
          lastStatus.set(c.id, c.status);
        }
      }
      /* orphans: published once, gone locally now. The marker drops only
         on a landed remove — a failed remove keeps the key in shadow so
         the next mirror pass retries instead of ghosting the entity */
      for (const key of Array.from(shadow.keys())) {
        if (live.has(key)) continue;
        try { await it.store.remove(key); shadow.delete(key); } catch {}
      }
      /* a failed wire shape whose entity is gone must be forgotten — a
         later re-create with identical content gets a fresh attempt */
      for (const key of Array.from(failedPublishes.keys())) {
        if (!live.has(key)) failedPublishes.delete(key);
      }
    } catch {
      /* best-effort mirror */
    } finally {
      mirroring = false;
      if (mirrorQueued) { mirrorQueued = false; void mirror(); }
    }
  }

  /* ── intake: cards.create + problem.retest ───────────────────────── */

  async function handleCards(rec) {
    const it = hub();
    const s = await whenApp();
    if (!s) throw new Error('flashcards app not ready');
    const p = (rec && rec.payload) || {};
    const cards = intakeCards(p);
    if (!cards.length) {
      /* sender-side contract: cards need BOTH q and a. A silent drop leaves
         the sender with no url and no clue — warn for debugging AND hand the
         rail a toast so the dead end is visible. */
      if (p && Array.isArray(p.cards) && p.cards.length) {
        console.warn(`[flashcards] ${rec.action}: dropped ${p.cards.length} card(s) missing q or a`, p.cards);
      }
      return { url: null, toast: 'Cards need both a question and an answer — nothing filed' };
    }

    const title = String(p.deckTitle || p.course ||
      (rec?.entity?.type === 'course' ? rec.entity.title : '') || 'Sent cards').slice(0, 200) || 'Sent cards';
    /* a palette send carries the course on the entity, not the payload —
       its binding stands in so cards file under the sender's course; a
       bare course entity IS the course (its key is canonical) */
    const entCourseId = rec?.entity?.type === 'course'
      ? rec.entity.courseId ?? rec.entity.key ?? rec.entity.id
      : rec?.entity?.courseId;
    const bound = await boundCourse(p.courseId ?? entCourseId, p.course ?? rec?.entity?.course);
    const want = normLite(title);
    /* deckId aims at a specific shelf (entity ids are exact); deckTitle is
       the fuzzy path — a title that matches nothing still mints a new deck,
       which is also how "start a deck called X" works */
    const deckTargetId = typeof p.deckId === 'string' && p.deckId
      ? p.deckId
      : rec?.entity?.type === 'deck' && rec.entity.id != null ? String(rec.entity.id) : '';
    let d = deckTargetId && s.decks[deckTargetId] ? s.decks[deckTargetId] : null;
    if (!d) d = Object.values(s.decks).find((x) => normLite(x && x.title) === want) || null;

    const createDeck = fn('createDeck'), newCard = fn('newCard'),
      diacritics = fn('diacritics') || ((x) => x),
      saveStore = fn('saveStore'), selectDeck = fn('selectDeck');
    if (!createDeck || !newCard) throw new Error('flashcards app not ready');

    if (!d) {
      d = createDeck(title, []);
      if (bound.course || p.course) d.course = bound.course || p.course;
      if (bound.courseId || p.courseId) d.courseId = bound.courseId || p.courseId;
    }

    const seen = new Set(d.cards.map((c) => normLite(c.q) + '' + normLite(c.a)));
    const created = [];
    for (const c of cards) {
      const q = diacritics(c.q), a = diacritics(c.a), ex = diacritics(c.ex);
      const fp = normLite(q) + '' + normLite(a);
      if (seen.has(fp)) continue;
      seen.add(fp);
      const card = newCard(q, a, ex);   // status 'new' = due now
      d.cards.push(card);
      created.push(card);
    }

    saveStore && saveStore();            // wrapper runs mirror()
    try { selectDeck && selectDeck(d.id); } catch {}

    /* lineage: the sent entity links to every card it produced —
       'retest' for problem.retest (workflow C), 'derived' for cards.create
       (workflow A — a margin note's selection becomes real cards). */
    if (rec && rec.entity && rec.entity.key && it?.links?.add) {
      const kind = rec.action === 'problem.retest' ? 'retest' : 'derived';
      for (const c of created) {
        try { await it.links.add(rec.entity.key, `flashcards:card:${c.id}`, kind); } catch {}
      }
    }

    if (created.length) {
      try {
        it?.events?.emit('card.created', {
          deckId: d.id, count: created.length,
          courseId: bound.courseId, course: bound.course,
          text: `${created.length} card${created.length > 1 ? 's' : ''} → ${d.title}`,
          url: deckUrl(d),
        });
      } catch {}
    }
    return { url: deckUrl(d) };
  }

  /* {deckId?|deckTitle?|entity} → strike a deck off the shelf. Mirrors the
     library's own delete path: drop the record, reselect or re-render, and
     let the mirror sweep the orphaned deck/card entities on its next pass. */
  async function handleDeckDelete(rec) {
    const s = await whenApp();
    if (!s) throw new Error('flashcards app not ready');
    const p = (rec && rec.payload) || {};
    const e = (rec && rec.entity) || {};
    let d = null;
    const byId = typeof p.deckId === 'string' && p.deckId ? p.deckId
      : e.type === 'deck' && e.id != null ? String(e.id) : '';
    if (byId && s.decks[byId]) d = s.decks[byId];
    if (!d) {
      const want = normLite(typeof p.deckTitle === 'string' ? p.deckTitle : e.title || '');
      if (want) d = Object.values(s.decks).find((x) => normLite(x && x.title) === want) || null;
    }
    if (!d) return { url: null, toast: 'that deck no longer exists' };
    const title = d.title;
    delete s.decks[d.id];
    const saveStore = fn('saveStore');
    saveStore && saveStore();
    /* keep the open view honest — same reselect/render the UI delete does */
    try {
      if (s.currentId === d.id) {
        const remaining = Object.keys(s.decks)[0];
        if (remaining) { const sel = fn('selectDeck'); if (sel) sel(remaining); else s.currentId = remaining; }
        else { s.currentId = null; const ra = fn('renderAll'); ra && ra(); }
      } else {
        const rl = fn('renderLibrary'); rl && rl();
      }
    } catch {}
    return { url: '/apps/flashcards/', navigate: false, toast: `“${title}” — deck deleted` };
  }

  /* ── boot: seed shadow from the store, wrap saveStore, first mirror ─ */

  /* module-scoped saveStore can't be monkey-patched through window —
     app.ts calls __fcSaveNotify() directly after each localStorage write. */
  let hooked = false;
  function hookStore() {
    if (hooked) return;
    hooked = true;
    (window as any).__fcSaveNotify = () => { try { void mirror(); } catch {} };
  }

  async function prime() {
    const it = hub();
    if (!it?.store?.list) return;
    try {
      const rows = await it.store.list({ app: 'flashcards' });
      for (const e of rows || []) {
        if (!e || !e.key) continue;
        /* only shadow the types this mirror owns — a flashcards:followup:*
           or other parked row isn't a stale deck/card, and pruning it in
           mirror() would retract an entity another flow is tracking (the
           same bug class proof's prime had) */
        if (e.type !== 'deck' && e.type !== 'card') continue;
        shadow.set(e.key, sig(e));
        if (e.type === 'card' && e.data && e.data.status) lastStatus.set(e.id, e.data.status);
      }
    } catch {}
  }

  function boot() {
    hookStore();
    void (async () => { await prime(); await mirror(); })();
  }

  function registerAdapter() {
    const it = hub();
    if (!it?.adapter) return;
    it.adapter({
      name: 'flashcards',
      title: 'Flashcards',
      summary: () => {
        const s = model();
        if (!s) return {};
        const decks = Object.values(s.decks);
        return {
          decks: decks.length,
          due: decks.reduce((n, d) => n + d.cards.filter((c) => c.status !== 'mastered').length, 0),
        };
      },
      intakes: {
        'cards.create': handleCards,
        'problem.retest': handleCards,
        'deck.delete': handleDeckDelete,
      },
      wake: () => { hookStore(); void mirror(); },
    });
    boot();
  }

  /* debug/test handle — same names the contract test drives */
  if (typeof window !== 'undefined') {
    window.__fcAdapter = {
      hub, model, whenApp, deckEntity, cardEntity, sig, intakeCards,
      boundCourse, mirror, handleCards, handleDeckDelete, hookStore, shadow, lastStatus,
    };
  }

  if (window.iterra) registerAdapter();
  else window.addEventListener('load', registerAdapter);
  hookStore();
}