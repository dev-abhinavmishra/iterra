import { useEffect, useMemo, useRef, useState } from 'react';
import { Search as SearchIcon, ArrowUpRight, Share2, Terminal, BookOpen } from 'lucide-react';
import { PLACES, PLACE_MAP, formatEntityType } from './places';
import type { Entity, StoreEntity } from './hub';
import { sendTo, readFeed, subscribeFeed, type FeedItem, type SendResult } from './hub';
import { subscribeShelf, togglePin, type ShelfPin } from './shelf';
import { iconForObjectType } from './ui/ObjectRow';
import { canDraftNoteDeck, openNoteDeckDraft } from './integration/ModalsHost';

interface Hit {
  app: string;
  label: string;
  sub: string;
  url: string;
  kind: 'command' | 'course' | 'entity' | 'place' | 'stir';
  key?: string;
  uat?: number;
  skey?: string;
  stype?: string;
  entity?: StoreEntity;
  run?: () => void;
}

const SEND_TARGETS: { to: string; action: string; label: string; payload?: Record<string, unknown> }[] = [
  { to: 'flashcards', action: 'cards.create', label: 'Draft flashcards' },
  { to: 'margin', action: 'note.create', label: 'New document in Study Materials' },
  { to: 'ink', action: 'note.create', label: 'New page in Notes' },
  { to: 'proof', action: 'step.append', label: 'Append a step in Calculations' },
  /* problem.create reads the sent entity's title as the prompt and its
     course binding for filing — a 'file this as a problem' path */
  { to: 'proof', action: 'problem.create', label: 'File as a problem in Calculations' },
  /* the intake contract requires kind — without it the register used to
     fabricate a bare session.completed mark with no label at all */
  { to: 'rhythm', action: 'log.activity', label: 'Log activity in Attendance', payload: { kind: 'session' } },
  /* block.plan reads the sent entity itself: material types bind as the
     slip's materialRef (the slip's Start opens the deck/note), and the
     entity's course/courseId stand in when no payload course is sent */
  { to: 'syllabus', action: 'block.plan', label: 'Schedule a study block in Planning' },
  /* task.add reads the sent entity itself: title/estimate/course bind onto a
     dump row; entity.courseId/course/topic stand in when payload is bare */
  { to: 'boxed', action: 'task.add', label: 'Add to Daily Board' },
  { to: 'timer', action: 'timer.start', label: 'Start a 25-minute focus session in Timer' },
];

export function Search({
  indexes,
  entities,
  open,
  onClose,
  onGo,
  onToggleTheme,
  onToggleContext,
}: {
  indexes: Record<string, Entity[]>;
  entities: StoreEntity[];
  open: boolean;
  onClose: () => void;
  onGo: (url: string) => void;
  onToggleTheme?: () => void;
  onToggleContext?: () => void;
}) {
  const [feed, setFeed] = useState<FeedItem[]>(() => readFeed());
  useEffect(() => subscribeFeed(setFeed), []);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  /* the palette floats over the whole workspace — prime glass surface */
  const [pins, setPins] = useState<ShelfPin[]>([]);
  useEffect(() => subscribeShelf(setPins), []);

  const [sendForKey, setSendForKey] = useState<string | null>(null);
  /* hit ids feed aria-activedescendant and the send submenu — commands can
     share a url ('#/today' toggles), so kind+app+label keep them unique */
  const hitId = (h: Hit) => h.skey || `${h.app}:${h.kind}:${h.url || ''}:${h.label}`;
  const [sentNote, setSentNote] = useState<string | null>(null);
  const [staged, setStaged] = useState<Hit[]>([]);

  const pinned = useMemo(() => {
    const s = new Set<string>();
    for (const p of pins) {
      s.add(p.url);
      const m = p.url.match(/^\/apps\/([a-z]+)\/?$/);
      if (m) s.add(`#/p/${m[1]}`);
    }
    return s;
  }, [pins]);

  const inputRef = useRef<HTMLInputElement>(null);

  const invokerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      invokerRef.current = document.activeElement as HTMLElement | null;
      setQ('');
      setSel(0);
      setSendForKey(null);
      setStaged([]);
      setSentNote(null);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      /* modal contract: Esc/close returns focus to whatever invoked the
         palette — otherwise keyboard users land on <body> each dismiss */
      invokerRef.current?.focus?.();
      invokerRef.current = null;
    }
  }, [open]);

  const hits = useMemo<Hit[]>(() => {
    const needle = q.trim().toLowerCase();

    const commands: Hit[] = [
      {
        app: 'terrain',
        kind: 'command',
        label: 'Ask iterra — chat with everything on the terrain',
        sub: 'Command · Assistant',
        url: '#/today',
        run: () => {
          /* flag survives the navigation — AskIterra may mount after this
             event already fired */
          try { sessionStorage.setItem('iterra:ask-open', '1'); } catch { /* ignore */ }
          window.dispatchEvent(new CustomEvent('iterra:ask-open'));
          onGo('#/today');
        },
      },
      {
        app: 'timer',
        kind: 'command',
        label: 'Start 25-minute focus session',
        sub: 'Command · Timer',
        url: '#/p/timer',
        run: () => {
          void sendTo({
            to: 'timer',
            action: 'timer.start',
            payload: { label: 'Focus session', minutes: 25, from: 'palette' },
          }).then((r) => onGo(r.url || '#/p/timer'));
        },
      },
      {
        app: 'ink',
        kind: 'command',
        label: 'Create new note in Notes',
        sub: 'Command · Notes',
        url: '#/p/ink',
      },
      {
        app: 'flashcards',
        kind: 'command',
        label: 'Create or import flashcard deck',
        sub: 'Command · Flashcards',
        url: '#/p/flashcards',
      },
      {
        app: 'margin',
        kind: 'command',
        label: 'Import study material or record lecture',
        sub: 'Command · Study Materials',
        url: '#/p/margin',
      },
      {
        app: 'syllabus',
        kind: 'command',
        label: 'Plan today’s study blocks',
        sub: 'Command · Planning',
        url: '#/p/syllabus',
      },
      {
        app: 'ink',
        kind: 'command',
        label: "Write in today's journal",
        sub: 'Command · Notes — opens the daily page',
        url: '#/p/ink?p=daily',
      },
      {
        app: 'terrain',
        kind: 'command',
        label: 'Browse the Library — everything in one place',
        sub: 'Command · Workspace',
        url: '#/library',
      },
      {
        app: 'terrain',
        kind: 'command',
        label: 'Open Courses — every course dossier',
        sub: 'Command · Workspace',
        url: '#/courses',
      },
      {
        app: 'terrain',
        kind: 'command',
        label: 'Open Today — the day’s plan and stirs',
        sub: 'Command · Workspace',
        url: '#/today',
      },
      {
        app: 'terrain',
        kind: 'command',
        label: 'Take the tour — a mosaic overview of the terrain',
        sub: 'Command · Workspace',
        url: '#/welcome',
      },
      {
        app: 'rhythm',
        kind: 'command',
        label: 'Check in a routine — today’s register',
        sub: 'Command · Attendance',
        url: '#/p/rhythm?p=today',
      },
      {
        app: 'timer',
        kind: 'command',
        label: 'Open the session ledger',
        sub: 'Command · Timer — logged sessions and CSV',
        url: '#/p/timer?p=stats',
      },
      {
        app: 'terrain',
        kind: 'command',
        label: 'Workspace settings — backup, restore, storage',
        sub: 'Command · Workspace',
        url: '#/settings',
      },
      ...(onToggleContext
        ? [
            {
              app: 'terrain',
              kind: 'command' as const,
              label: 'Show or hide the details panel',
              sub: 'Command · Workspace',
              url: '#/today',
              run: () => onToggleContext(),
            },
          ]
        : []),
      ...(onToggleTheme
        ? [
            {
              app: 'terrain',
              kind: 'command' as const,
              label: 'Switch between Paper and Graphite themes',
              sub: 'Command · Appearance',
              url: '#/today',
              run: () => onToggleTheme(),
            },
          ]
        : []),
    ];

    const places: Hit[] = PLACES.map((p) => ({
      app: p.id,
      kind: 'place',
      label: p.label,
      sub: `${p.place} — ${p.shortDesc}`,
      url: `#/p/${p.id}`,
    }));

    // Courses
    const courseSet = new Map<string, { code: string; name?: string }>();
    for (const e of entities || []) {
      if (e.type === 'course') {
        const code = (e.data?.code as string) || e.course || e.title || '';
        if (code) courseSet.set(code.toLowerCase(), { code, name: e.title !== code ? e.title : undefined });
      } else if (e.course && !courseSet.has(e.course.toLowerCase())) {
        courseSet.set(e.course.toLowerCase(), { code: e.course });
      }
    }
    const courseHits: Hit[] = [...courseSet.values()].map((c) => ({
      app: 'syllabus',
      kind: 'course',
      label: `${c.code}${c.name ? ` — ${c.name}` : ''}`,
      sub: 'Course workspace',
      url: `#/c/${encodeURIComponent(c.code)}`,
      key: c.code,
    }));

    const ents: Hit[] = [];
    const seen = new Set<string>();
    for (const e of entities || []) {
      if (!e?.title || e.type === 'course') continue;
      const sig = `${e.url || ''}|${e.title}`;
      seen.add(sig);
      ents.push({
        app: e.app,
        kind: 'entity',
        label: e.title,
        sub: [formatEntityType(e.type), PLACE_MAP[e.app]?.label || e.app, e.sub, e.course, e.topic]
          .filter(Boolean)
          .join(' · '),
        url: e.url || `#/p/${e.app}`,
        key: e.course || e.topic || undefined,
        uat: e.updatedAt || 0,
        skey: e.key,
        stype: e.type,
        entity: e,
      });
    }

    for (const [app, list] of Object.entries(indexes)) {
      for (const e of list || []) {
        if (!e?.title) continue;
        if (seen.has(`${e.url || ''}|${e.title}`)) continue;
        ents.push({
          app,
          kind: 'entity',
          label: e.title,
          sub: [formatEntityType(e.t), PLACE_MAP[app]?.label || app, e.sub, e.course, e.topic]
            .filter(Boolean)
            .join(' · '),
          url: e.url || `#/p/${app}`,
          key: e.course || e.topic || undefined,
          stype: e.t,
        });
      }
    }

    const stirs: Hit[] = needle
      ? feed.map((f) => ({
          app: f.app,
          kind: 'stir' as const,
          label: f.text,
          sub: `Activity · ${PLACE_MAP[f.app]?.label || f.app}`,
          url: f.url || `#/p/${f.app}`,
          /* feed items carry `at` — fresher stirs rank above same-rank hits */
          uat: f.at || 0,
        }))
      : [];

    if (!needle) {
      const recent = ents.filter((e) => e.uat).sort((a, b) => (b.uat || 0) - (a.uat || 0));
      const recentSet = new Set(recent);
      const rest = ents.filter((e) => !recentSet.has(e));
      /* places before courses — the browse list is a launcher first;
         a full course catalogue would push the eight tools off-screen */
      return [...commands.slice(0, 4), ...places, ...courseHits, ...recent, ...rest].slice(0, 64);
    }

    const all = [...commands, ...courseHits, ...places, ...ents, ...stirs];
    const rank = (h: Hit) => {
      const l = h.label.toLowerCase();
      const s = h.sub.toLowerCase();
      if (l.startsWith(needle)) return 0;
      if (l.includes(needle)) return 1;
      if (s.includes(needle)) return 2;
      if (h.app.includes(needle)) return 3;
      return 9;
    };
    return all
      .map((h) => ({ h, r: rank(h) }))
      .filter((x) => x.r < 9)
      /* same rank → most recently touched wins; alphabetical last */
      .sort((a, b) => a.r - b.r || (b.h.uat || 0) - (a.h.uat || 0) || a.h.label.localeCompare(b.h.label))
      .map((x) => x.h);
  }, [q, indexes, entities, feed, onGo, onToggleContext, onToggleTheme]);

  const groups = useMemo<{ header: string | null; items: { h: Hit; i: number }[] }[]>(() => {
    if (q.trim()) return [{ header: null, items: hits.map((h, i) => ({ h, i })) }];
    const commands = hits.filter((h) => h.kind === 'command');
    const courses = hits.filter((h) => h.kind === 'course');
    const places = hits.filter((h) => h.kind === 'place');
    const nonPlaces = hits.filter((h) => h.kind === 'entity');
    const recentIdx = new Set(
      nonPlaces
        .filter((h) => h.uat)
        .sort((a, b) => (b.uat || 0) - (a.uat || 0))
        .slice(0, 8)
        .map((h) => hits.indexOf(h)),
    );
    const byKey = new Map<string, { label: string; items: { h: Hit; i: number }[] }>();
    const loose: { h: Hit; i: number }[] = [];
    const recent: { h: Hit; i: number }[] = [];
    hits.forEach((h, i) => {
      if (h.kind !== 'entity') return;
      if (recentIdx.has(i)) {
        recent.push({ h, i });
        return;
      }
      const key = (h.key || '').toLowerCase();
      if (!key) {
        loose.push({ h, i });
        return;
      }
      if (!byKey.has(key)) byKey.set(key, { label: h.key!, items: [] });
      byKey.get(key)!.items.push({ h, i });
    });

    const out: { header: string | null; items: { h: Hit; i: number }[] }[] = [];
    if (recent.length) out.push({ header: 'Recent work', items: recent });
    if (commands.length) out.push({ header: 'Quick actions', items: commands.map((h) => ({ h, i: hits.indexOf(h) })) });
    if (courses.length) out.push({ header: 'Course workspaces', items: courses.map((h) => ({ h, i: hits.indexOf(h) })) });
    out.push({ header: 'Tools', items: places.map((h) => ({ h, i: hits.indexOf(h) })) });
    for (const g of byKey.values()) out.push({ header: g.label, items: g.items });
    if (loose.length) out.push({ header: 'Unfiled', items: loose });
    return out;
  }, [hits, q]);

  useEffect(() => setSel(0), [hits.length]);

  /* arrow/hover moves sel without moving the list — keep the active row
     visible. 'nearest' is a no-op when it's already on screen, so mouse
     hover doesn't yank the scroll position. */
  useEffect(() => {
    if (!open) return;
    const el = document.getElementById(`sr-${hitId(hits[sel])}`);
    el?.scrollIntoView?.({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, open, hits.length]);

  const sendHit = useMemo(() => {
    if (!sendForKey) return null;
    return hits.find((h) => hitId(h) === sendForKey) || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendForKey, hits]);

  const [blinks, setBlinks] = useState<{ key: string; title: string; url?: string }[]>([]);
  useEffect(() => {
    const it = (window as any).iterra;
    const e = sendHit?.entity;
    if (!it?.links?.for || !e?.key) {
      setBlinks([]);
      return;
    }
    let alive = true;
    it.links
      .for(e.key)
      .then((r: any) => {
        if (!alive) return;
        const rows = [...(r?.out || []), ...(r?.inn || [])];
        const other = (l: any) => (l?.from === e.key ? l?.to : l?.from);
        setBlinks(
          rows.slice(0, 6).map((l) => {
            const k = other(l);
            const ent = (entities || []).find((x) => x.key === k);
            return { key: k, title: ent?.title || k?.split(':').slice(2).join(':') || k, url: ent?.url };
          }),
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sendForKey]);

  const doSend = async (h: Hit, t: { to: string; action: string; label: string; payload?: Record<string, unknown> }) => {
    setSendForKey(null);
    if (!h.entity) return;
    if (t.action === 'cards.create') {
      await openNoteDeckDraft(h.entity, setSentNote, onClose);
      return;
    }
    const r = await sendTo({ to: t.to, action: t.action, entity: h.entity, payload: t.payload });
    if (!r.ok) {
      setSentNote(`Couldn't send — ${r.error || 'the tool may still be starting'}`);
      return;
    }
    const label = PLACE_MAP[t.to]?.label || t.to;
    setSentNote(
      r.toast ||
        (r.delivered === 'direct'
          ? `Sent to ${label}`
          : `Queued for ${label} — it'll arrive next time you open it`),
    );
    window.setTimeout(() => setSentNote((n) => (n ? null : n)), 5000);
    if (r.url) {
      window.setTimeout(() => {
        setSentNote(null);
        onGo(r.url!);
        onClose();
      }, 900);
    }
  };

  const activateHit = (h: Hit) => {
    if (h.run) {
      h.run();
      onClose();
      return;
    }
    onGo(h.url);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[10vh] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search and command palette"
    >
      <div
        className="border border-[var(--color-line-2)] bg-[var(--color-sheet)] shadow-xl anim-rise w-full max-w-2xl overflow-hidden rounded-[20px]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          /* Escape lives on the panel, not the input — focus can sit on a
             result row or send-submenu button after Tab/arrow navigation,
             and Escape must still dismiss (submenu first, palette second) */
          if (e.key !== 'Escape') return;
          e.stopPropagation();
          if (sendForKey) setSendForKey(null);
          else onClose();
        }}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--color-line)] px-4 py-3">
          <SearchIcon className="h-4 w-4 text-[var(--color-accent)] shrink-0" />
          <input
            ref={inputRef}
            value={q}
            role="combobox"
            aria-expanded={hits.length > 0}
            aria-controls="iterra-search-results"
            aria-activedescendant={hits[sel] ? `sr-${hitId(hits[sel])}` : undefined}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                /* submenu open: ↓ hands focus to its first action — the
                   buttons are unreachable by Tab (the input eats it to
                   toggle), so without this they're mouse-only */
                if (sendForKey) {
                  const first = document.querySelector<HTMLButtonElement>(
                    `#iterra-search-results [data-send-for="${sendForKey}"] button`,
                  );
                  first?.focus();
                  return;
                }
                setSel((s) => Math.min(s + 1, hits.length - 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSel((s) => Math.max(s - 1, 0));
              }
              /* ⌘/Ctrl+Enter stages the highlighted entity for a batch
                 send — the keyboard path to what Shift+click does with
                 the mouse, so batch send isn't pointer-only */
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && hits[sel]?.entity) {
                e.preventDefault();
                const h = hits[sel]!;
                setStaged((cur) =>
                  cur.some((x) => hitId(x) === hitId(h))
                    ? cur.filter((x) => hitId(x) !== hitId(h))
                    : [...cur, h],
                );
                return;
              }
              if (e.key === 'Enter' && hits[sel]) {
                activateHit(hits[sel]);
              }
              if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p' && hits[sel]) {
                e.preventDefault();
                const h = hits[sel];
                togglePin({ app: h.app, title: h.label, url: h.url });
              }
              if ((e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey)) && hits[sel]?.entity) {
                e.preventDefault();
                setSendForKey((cur) =>
                  hits[sel] && cur === hitId(hits[sel]) ? null : hits[sel] ? hitId(hits[sel]) : cur,
                );
              }
              if (e.key === 'ArrowLeft' && sendForKey) {
                e.preventDefault();
                setSendForKey(null);
              }
            }}
            placeholder="Search notes, decks, problems, courses — or run a command…"
            title="Search notes, decks, problems, courses, or run a command…"
            aria-label="Search or run a command"
            className="w-full bg-transparent text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-faint)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--color-line)] bg-[var(--color-sheet-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-mute)]">
            ESC
          </kbd>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--color-line)] bg-[var(--color-paper)]/60 px-4 py-1.5 font-mono text-[10px] text-[var(--color-faint)]">
          <span>↑↓ navigate</span>
          <span>·</span>
          <span>↵ open</span>
          <span>·</span>
          <span>⌘P pin to shelf</span>
          <span>·</span>
          <span>⌘↵ stage for batch send</span>
          <span>·</span>
          <span>→ inspect &amp; send</span>
          <span>·</span>
          <span>⌘1–9 tools · ⌘0 today</span>
        </div>

        {staged.length > 0 && (
          <div className="anim-pop flex flex-wrap items-center gap-2 border-b border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)] px-4 py-2">
            <span className="text-[11px] font-semibold text-[var(--color-accent)]">
              {staged.length} selected →
            </span>
            {SEND_TARGETS.filter(t => t.action !== 'cards.create').map((t) => (
              <button
                key={t.to + t.action}
                type="button"
                className="rounded-[4px] border border-[var(--color-accent)]/40 bg-[var(--color-sheet)] px-2 py-0.5 text-[11px] text-[var(--color-ink)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-fg)] cursor-pointer"
                onClick={() => {
                  const batch = staged.slice();
                  setStaged([]);
                  setSendForKey(null);
                  Promise.all(
                    batch.map((h) =>
                      h.entity
                        ? sendTo({ to: t.to, action: t.action, entity: h.entity, payload: t.payload })
                        : Promise.resolve<SendResult>({ ok: false }),
                    ),
                  ).then((rs) => {
                    /* a declined delivery reports ok:true + url:null — it
                       landed but the handler refused it; counting it as
                       sent would lie about the batch */
                    const landed = rs.filter(
                      (r) => r.ok && (r.delivered === 'queued' || r.url != null),
                    ).length;
                    const label = PLACE_MAP[t.to]?.label || t.to;
                    setSentNote(
                      landed === batch.length
                        ? `${landed}/${batch.length} sent to ${label}`
                        : `${landed}/${batch.length} sent to ${label} — the rest couldn't be delivered`,
                    );
                    window.setTimeout(() => setSentNote((n) => (n ? null : n)), 5000);
                  });
                }}
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              className="ml-auto text-[11px] text-[var(--color-mute)] hover:underline cursor-pointer"
              onClick={() => setStaged([])}
            >
              Clear
            </button>
          </div>
        )}

        {sentNote && (
          <div className="anim-fade flex items-center gap-2 border-b border-[var(--color-line)] bg-[var(--color-accent-soft)] px-4 py-1.5 text-[12px] text-[var(--color-accent)]">
            <span className="min-w-0 flex-1 truncate font-medium">{sentNote}</span>
          </div>
        )}

        <ul id="iterra-search-results" role="listbox" className="today-rail max-h-[56vh] overflow-y-auto py-1.5">
          {hits.length ? (
            groups.map((g, gi) => (
              <li key={g.header ?? `g${gi}`} role="presentation">
                {g.header && (
                  <div className="px-4 pb-1 pt-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
                    {g.header}
                  </div>
                )}
                <ul role="presentation">
                  {g.items.map(({ h, i }) => (
                    <li
                      key={`${h.app}-${h.url}-${h.label}-${i}`}
                      id={`sr-${hitId(h)}`}
                      role="option"
                      aria-selected={i === sel}
                    >
                      <div
                        onMouseEnter={() => setSel(i)}
                        className={`flex w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                          i === sel ? 'bg-[var(--color-accent-soft)]/75' : 'hover:bg-[var(--color-sheet-hover)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => activateHit(h)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer focus:outline-none"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[var(--color-line)] bg-[var(--color-sheet-2)] text-[var(--color-accent)]">
                            {h.kind === 'command' ? (
                              <Terminal className="h-3.5 w-3.5" />
                            ) : h.kind === 'course' ? (
                              <BookOpen className="h-3.5 w-3.5" />
                            ) : (
                              iconForObjectType(h.stype || '', h.app)
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium text-[var(--color-ink)]">
                              {h.label}
                            </span>
                            {h.sub && (
                              <span className="block truncate text-[11px] text-[var(--color-mute)]">
                                {h.sub}
                              </span>
                            )}
                          </span>
                        </button>

                        {pinned.has(h.url) && (
                          <span className="shrink-0 text-[11px] text-[var(--color-accent)]" title="Pinned on the shelf">
                            ◈
                          </span>
                        )}
                        {staged.some((x) => hitId(x) === hitId(h)) && (
                          <span className="shrink-0 text-[11px] font-semibold text-[var(--color-accent)]" title="Staged for batch send">
                            ✓
                          </span>
                        )}
                        {h.entity && (
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setSel(i);
                              if (ev.shiftKey) {
                                setStaged((cur) =>
                                  cur.some((x) => hitId(x) === hitId(h))
                                    ? cur.filter((x) => hitId(x) !== hitId(h))
                                    : [...cur, h],
                                );
                                return;
                              }
                              setSendForKey((cur) => (cur === hitId(h) ? null : hitId(h)));
                            }}
                            aria-label={`Inspect or send ${h.label}`}
                            title="Inspect or send to another tool (→)"
                            className={`shrink-0 rounded p-1 text-[11px] cursor-pointer ${
                              sendForKey === hitId(h)
                                ? 'bg-[var(--color-accent)] text-[var(--color-accent-fg)]'
                                : 'text-[var(--color-faint)] hover:text-[var(--color-ink)]'
                            }`}
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => activateHit(h)}
                          aria-label={`Open ${h.label}`}
                          className="shrink-0 text-[11px] text-[var(--color-faint)] cursor-pointer"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {sendForKey === hitId(h) && (
                        <div
                          className="anim-pop border-y border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-2.5"
                          data-send-for={hitId(h)}
                          role="group"
                          aria-label={`Inspect or send ${h.label}`}
                          onKeyDown={(e) => {
                            /* roving ↑↓/←→ inside the submenu; Esc/← returns
                               to the search input (mirrors the input-side
                               contract that opened it) */
                            const btns = [...e.currentTarget.querySelectorAll('button')];
                            const idx = btns.indexOf(e.target as HTMLButtonElement);
                            if (idx < 0) return;
                            if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                              e.preventDefault();
                              btns[(idx + 1) % btns.length]?.focus();
                            } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                              e.preventDefault();
                              if (idx === 0 || e.key === 'ArrowLeft') {
                                setSendForKey(null);
                                inputRef.current?.focus();
                              } else btns[idx - 1]?.focus();
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              setSendForKey(null);
                              inputRef.current?.focus();
                            }
                          }}
                        >
                          {h.entity && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pb-2 text-[11px] text-[var(--color-mute)]">
                              <span className="font-mono font-semibold uppercase text-[var(--color-accent)]">
                                {formatEntityType(h.entity.type)}
                              </span>
                              {h.entity.course && <span>· Course: {h.entity.course}</span>}
                              {h.entity.topic && <span>· Topic: {h.entity.topic}</span>}
                              {(() => {
                                /* commitments store ISO strings; cards store
                                   ms epochs (0 = due now, shown as due) */
                                const raw = h.entity.data?.dueAt;
                                const ms =
                                  typeof raw === 'number' ? raw
                                  : typeof raw === 'string' ? Date.parse(raw) : NaN;
                                if (!Number.isFinite(ms)) return null;
                                /* flashcards mark due cards with dueAt:0 —
                                   0 is a sentinel, not the epoch */
                                if (ms === 0) return <span className="text-[var(--color-warn)]">· Due now</span>;
                                const past = ms <= Date.now();
                                return (
                                  <span className={past ? 'text-[var(--color-warn)]' : ''}>
                                    · {past ? 'Was due' : 'Due'}{' '}
                                    {new Date(ms).toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                    })}
                                  </span>
                                );
                              })()}
                            </div>
                          )}
                          {blinks.length > 0 && sendHit === h && (
                            <div className="flex flex-wrap gap-1.5 pb-2">
                              {blinks.map((b) => (
                                <button
                                  key={b.key}
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    if (b.url) {
                                      onGo(b.url);
                                      onClose();
                                    }
                                  }}
                                  className="rounded-[4px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                                >
                                  Connected: {b.title}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-faint)]">
                            Send “{h.label}” to:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {SEND_TARGETS.filter(t => t.action !== 'cards.create' || (h.entity && canDraftNoteDeck(h.entity))).map((t) => (
                              <button
                                key={`${t.to}:${t.action}`}
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  void doSend(h, t);
                                }}
                                className="rounded-[4px] border border-[var(--color-line)] bg-[var(--color-sheet)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-ink)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] cursor-pointer"
                              >
                                {t.label}
                              </button>
                            ))}
                            {/* open syllabus work can file done straight from the
                                palette — completion is a send like any other */}
                            {h.entity?.app === 'syllabus' &&
                              (h.entity.type === 'commitment' || h.entity.type === 'block') &&
                              !(h.entity.data?.status === 'done' || h.entity.data?.status === 'dropped' ||
                                h.entity.data?.state === 'done') && (
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  void doSend(h, {
                                    to: 'syllabus',
                                    action: h.entity!.type === 'commitment' ? 'commitment.done' : 'block.done',
                                    label: `Mark ${h.entity!.type === 'commitment' ? 'commitment' : 'slip'} done`,
                                  });
                                }}
                                className="rounded-[4px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--color-accent)] hover:border-[var(--color-accent)] cursor-pointer"
                              >
                                Mark {h.entity.type === 'commitment' ? 'commitment' : 'slip'} done
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))
          ) : (
            <li className="px-4 py-8 text-center text-[13px] text-[var(--color-mute)]">
              Nothing matched — try a different word, or browse the tools below.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
