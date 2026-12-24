/* Typed client for the hub store the app bridges publish into
   (window.iterra is loaded globally via /iterra-hub.js). */

declare global {
  interface Window {
    iterra?: {
      register(app: string, opts: { title?: string; summary?: () => unknown; ownKeys?: string[] }): void;
      focus?(app: string): void;
      ownKeys?(app: string): string[];
      active?(): string | undefined;
      apps(): Record<string, Presence>;
      open(url: string): void;
      openApp?(name: string, url?: string): void;
      /** open the shell's Ask iterra card, optionally sending a prompt */
      ask?(prompt?: string): boolean;
      selfBase?(): string;
      interceptNav?(): void;
      doc(ns: string): {
        get(): unknown;
        set(v: unknown): void;
        setField?(field: string, v: unknown): void;
        subscribe(cb: (v: unknown) => void): () => void;
      };
      index?(app: string): Entity[];
      onIndex?(cb: () => void): () => void;
      feed?(item: { app?: string; text: string; url?: string; course?: string; topic?: string }): void;
      ready?: Promise<unknown>;
      isFramed(): boolean;
      adapter?(o: {
        name: string;
        title?: string;
        summary?: () => unknown;
        intakes?: Record<string, (rec: IntakeRecord) => unknown>;
        wake?: () => void;
      }): unknown;
      store?: {
        ready?: Promise<unknown>;
        put(e: Record<string, unknown>): Promise<{ ok: boolean; entity?: StoreEntity; error?: string }>;
        get(key: string): Promise<StoreEntity | null>;
        list(q?: { app?: string; type?: string; courseId?: string }): Promise<StoreEntity[]>;
        search(text: string): Promise<StoreEntity[]>;
        due?(q?: Record<string, unknown>): Promise<StoreEntity[]>;
        remove(key: string): Promise<{ ok: boolean }>;
        subscribe(cb: (kind: string, data: unknown) => void): () => void;
      };
      courses?: {
        list(): Promise<StoreEntity[]>;
        byCode(code: string): Promise<StoreEntity | null>;
        resolve?(ref: unknown): Promise<StoreEntity | null>;
      };
      send?(opts: SendOpts): Promise<SendResult>;
      events?: {
        emit(type: string, payload?: Record<string, unknown>): Promise<{ ok: boolean }>;
        list(q?: { type?: string; app?: string; limit?: number }): Promise<StoreEvent[]>;
        on(match: string | string[], cb: (rec: StoreEvent) => void): () => void;
      };
      links?: {
        add(l: Record<string, unknown>): unknown;
        remove(id: string): unknown;
        for(key: string): Promise<unknown[]>;
        list(q?: Record<string, unknown>): Promise<unknown[]>;
      };
      intakes?: {
        send(opts: SendOpts): Promise<SendResult>;
        pending(app: string): Promise<IntakeRecord[]>;
        get(id: string): Promise<IntakeRecord | null>;
        resolve(id: string, result: unknown): Promise<unknown>;
        onDeliver(app: string, action: string | ((rec: IntakeRecord) => unknown), handler?: (rec: IntakeRecord) => unknown): () => void;
        when(id: string, timeoutMs?: number): Promise<IntakeRecord | null>;
        drain(app: string, done?: () => void): void;
      };
      sync?: {
        attach?(adapter: Record<string, unknown>, opts?: { pollMs?: number }): Promise<unknown>;
        detach?(reason?: string): unknown;
        status(): Record<string, unknown>;
        setEnabled?(enabled: boolean): { ok: boolean; enabled?: boolean; error?: string };
        setProviderAvailable?(available: boolean): void;
        setPausedReason?(reason?: string): void;
      };
      core?: { version: number; eventTypes: Record<string, number>; entityTypes: Record<string, number> };
    };
  }
}

export interface IntakeRecord {
  id: string;
  to: string;
  from?: string;
  action: string;
  entity?: Partial<StoreEntity>;
  payload?: Record<string, unknown>;
  at?: number;
  delivered?: boolean;
  result?: { url?: string; toast?: string; [k: string]: unknown };
  attempts?: number;
  lastError?: string;
}

/* ── canonical store client (the hub's shared layer — WIRING §8/ADAPTER) ── */

export interface StoreEntity {
  key: string;
  app: string;
  type: string;
  id: string;
  courseId?: string;
  course?: string;
  topic?: string;
  title?: string;
  sub?: string;
  url?: string;
  lang?: string;
  data?: Record<string, unknown>;
  createdAt?: number;
  updatedAt?: number;
  v?: number;
}

export interface StoreEvent {
  seq?: number;
  type: string;
  app: string;
  payload?: Record<string, unknown>;
  at: number;
}

export interface SendOpts {
  to: string;
  action: string;
  entity?: Partial<StoreEntity>;
  payload?: Record<string, unknown>;
}

export interface SendResult {
  ok: boolean;
  id?: string;
  delivered?: 'direct' | 'queued';
  url?: string | null;
  /* a declined delivery ({url:null}) carries the handler's reason here —
     senders should phrase it, not a blanket 'sent' */
  toast?: string;
  error?: string;
}

/** every entity in the canonical store, newest-updated first. No cap —
    this is the truth, not the published index mirror. */
export async function storeListAll(): Promise<StoreEntity[]> {
  const it = window.iterra;
  if (!it?.store?.list) return [];
  try {
    return (await it.store.list({})) || [];
  } catch {
    return [];
  }
}

export async function storeSearch(q: string): Promise<StoreEntity[]> {
  const it = window.iterra;
  if (!it?.store?.search || !q.trim()) return [];
  try {
    return (await it.store.search(q.trim())) || [];
  } catch {
    return [];
  }
}

export async function storeList(q: { app?: string; type?: string; courseId?: string }): Promise<StoreEntity[]> {
  const it = window.iterra;
  if (!it?.store?.list) return [];
  try {
    return (await it.store.list(q)) || [];
  } catch {
    return [];
  }
}

export async function storeCourses(): Promise<StoreEntity[]> {
  const it = window.iterra;
  if (!it?.courses?.list) return [];
  try {
    return (await it.courses.list()) || [];
  } catch {
    return [];
  }
}

export async function sendTo(opts: SendOpts): Promise<SendResult> {
  const it = window.iterra;
  if (!it?.send) return { ok: false, error: 'no hub' };
  try {
    return await it.send(opts);
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

/** wake a keep-alive frame so its adapter refreshes from the store */
/* oldest pending intake id for a place — a cold frame mounts AT
   '?intake=<id>' so its boot-drain lands on the delivered result
   (a bare mount would resolve the send without ever showing it). */
export async function firstPendingIntake(app: string): Promise<string | null> {
  const it = (window as any).iterra;
  if (!it?.intakes?.pending) return null;
  try {
    const rows = await it.intakes.pending(app);
    return rows?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

/* queued sends waiting in each app's intake — the switcher badge shows
   'N waiting' so a queued transfer is visible, not silent. A record whose
   handler keeps declining (attempts + lastError stamped by the hub) is
   stuck, not merely queued — surfaced so the terrain doesn't lie. */
export interface IntakeWait { count: number; stuck: string | null }

export async function pendingIntakes(): Promise<Record<string, IntakeWait>> {
  const it = (window as any).iterra;
  const out: Record<string, IntakeWait> = {};
  if (!it?.intakes?.pending) return out;
  /* union of known places + live presence — a queued send to an app the
     roster doesn't list (new module, renamed place) still badges rather
     than vanishing from the switcher */
  const apps = new Set(['syllabus', 'rhythm', 'flashcards', 'ink', 'margin', 'gradestack', 'timer', 'proof', 'boxed']);
  try { Object.keys(it.apps?.() ?? {}).forEach((a) => apps.add(a)); } catch { /* optional */ }
  for (const p of apps) {
    try {
      const rows = await it.intakes.pending(p);
      if (!rows?.length) continue;
      const worst = rows.reduce((m: number, r: any) => Math.max(m, r.attempts || 0), 0);
      const err = rows.find((r: any) => (r.attempts || 0) === worst)?.lastError;
      out[p] = { count: rows.length, stuck: worst >= 3 ? (err || 'still trying') : null };
    } catch { /* count stays absent */ }
  }
  return out;
}

/** subscribe to canonical-store changes (entity puts/removes, events,
    links, intake writes). Re-read via storeList / storeSearch — the
    callback payload is just a poke. */
export function subscribeStore(cb: () => void): () => void {
  const it = window.iterra;
  if (it?.store?.subscribe) {
    try {
      return it.store.subscribe(() => cb());
    } catch { /* fall through to polling */ }
  }
  /* no store subscribe (old hub) — poll the shared surface like the
     other subscribers do */
  const t = window.setInterval(cb, 2500);
  return () => window.clearInterval(t);
}

export interface Presence {
  app: string;
  title: string;
  summary: unknown;
  at: number;
  /** true when the entry was published from inside the terrain frame —
      solo copies also publish but may not overwrite a fresh framed entry */
  framed?: boolean;
}

export function readPresences(): Record<string, Presence> {
  try {
    return JSON.parse(localStorage.getItem('iterra.v1.apps') || '{}');
  } catch {
    return {};
  }
}

export function subscribePresences(cb: (p: Record<string, Presence>) => void): () => void {
  const emit = () => cb(readPresences());
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === 'iterra.v1.apps') emit();
  };
  window.addEventListener('storage', onStorage);
  const t = window.setInterval(emit, 2500);
  emit();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.clearInterval(t);
  };
}

/* The commons — apps' namespaced fields on iterra.doc('shared'), each
   stamped { v, by, at } by its writer (docs/WIRING.md §7). */
export interface SharedField<T = any> {
  v: T;
  by: string;
  at: number;
}

export function readShared(): Record<string, SharedField> {
  try {
    const m = JSON.parse(localStorage.getItem('iterra.v1.doc.shared') || '{}');
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  } catch {
    return {};
  }
}

export function subscribeShared(cb: (m: Record<string, SharedField>) => void): () => void {
  const emit = () => cb(readShared());
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === 'iterra.v1.doc.shared') emit();
  };
  window.addEventListener('storage', onStorage);
  const t = window.setInterval(emit, 2500);
  emit();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.clearInterval(t);
  };
}

/* Entity index — apps publish their top-level entities to
   iterra.doc('index.<app>') (docs/WIRING.md §7). The shell turns it into
   the unified palette. */
export interface Entity {
  t?: string;
  id?: string;
  title?: string;
  sub?: string;
  course?: string;
  topic?: string;
  url?: string;
  at?: number;
}

export function readIndexes(): Record<string, Entity[]> {
  const out: Record<string, Entity[]> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i) || '';
    const m = k.match(/^iterra\.v1\.doc\.index\.([a-z]+)$/);
    if (!m) continue;
    try {
      const d = JSON.parse(localStorage.getItem(k) || 'null');
      /* index docs can carry nulls (sparse-array deletes serialize as
         null) — drop non-entities here so no consumer has to re-guard */
      out[m[1]] = Array.isArray(d?.entities) ? d.entities.filter((e: Entity | null) => e && typeof e === 'object') : [];
    } catch { /* ignore */ }
  }
  return out;
}

export function subscribeIndexes(cb: (m: Record<string, Entity[]>) => void): () => void {
  const emit = () => cb(readIndexes());
  const onStorage = (ev: StorageEvent) => {
    if (/^iterra\.v1\.doc\.index\.[a-z]+$/.test(ev.key || '')) emit();
  };
  window.addEventListener('storage', onStorage);
  const t = window.setInterval(emit, 2500);
  emit();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.clearInterval(t);
  };
}

/* Activity feed — iterra.doc('feed'), newest-first cap 30 (WIRING §7). */
export interface FeedItem {
  app: string;
  text: string;
  url?: string;
  at: number;
  /* optional linkage keys — emitters tag the stir with the course/topic it
     belongs to so dossiers file it without needing the url to resolve */
  course?: string;
  topic?: string;
}

export function readFeed(): FeedItem[] {
  try {
    const d = JSON.parse(localStorage.getItem('iterra.v1.doc.feed') || 'null');
    if (!Array.isArray(d?.items)) return [];
    /* drop rows missing the fields the rail renders — a corrupt item
       shouldn't produce a blank row with 'NaN ago' beside it */
    return d.items.filter(
      (f: FeedItem | null) =>
        !!f && typeof f === 'object' && typeof f.text === 'string' &&
        typeof f.app === 'string' && typeof f.at === 'number',
    );
  } catch {
    return [];
  }
}

export function subscribeFeed(cb: (items: FeedItem[]) => void): () => void {
  const emit = () => cb(readFeed());
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === 'iterra.v1.doc.feed') emit();
  };
  window.addEventListener('storage', onStorage);
  const t = window.setInterval(emit, 2500);
  emit();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.clearInterval(t);
  };
}
