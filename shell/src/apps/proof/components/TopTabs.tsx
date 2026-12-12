import { cn } from '../lib/utils';
import type { RouteState } from '../App';
import { HelpCircle } from 'lucide-react';
import { isIntegrated } from '../../theme';

export type ViewKey =
  | 'today'
  | 'library'
  | 'session'
  | 'attempt'
  | 'compare'
  | 'ledger'
  | 'progress'
  | 'import'
  | 'settings';

const TABS: { key: ViewKey; label: string; kbd: string }[] = [
  { key: 'today', label: 'Today', kbd: 'T' },
  { key: 'library', label: 'Library', kbd: 'L' },
  { key: 'session', label: 'Session', kbd: 'S' },
  { key: 'ledger', label: 'Errors', kbd: 'E' },
  { key: 'progress', label: 'Progress', kbd: 'P' },
  { key: 'import', label: 'Import', kbd: 'I' },
];

export function TopTabs({
  route,
  goView,
  due,
  onHelp,
}: {
  route: RouteState;
  goView: (v: ViewKey) => void;
  due: number;
  onHelp: () => void;
}) {
  return (
    <header className="no-print flex items-center justify-between gap-2 px-4 sm:px-5" role="banner">
      <div className="order-2 flex items-center gap-1 pb-1 sm:order-3">
        {/* settings live in the terrain's central surface when integrated —
            still reachable via #/p/proof?settings */}
        {!isIntegrated() && (
          <button className="dtab" onClick={() => goView('settings')} aria-current={route.view === 'settings' ? 'page' : undefined}>
            Settings
          </button>
        )}
        <button className="xbtn text-[var(--color-ink)] hover:text-[var(--color-blueprint)]" onClick={onHelp} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">
          <HelpCircle size={16} />
        </button>
      </div>
      <nav className="proof-nav order-1 flex min-w-0 items-end gap-0.5 overflow-x-auto whitespace-nowrap" aria-label="Views">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={cn('dtab', route.view === t.key && 'dtab--on')}
              onClick={() => goView(t.key)}
              aria-current={route.view === t.key ? 'page' : undefined}
            >
              {t.label}
              {t.key === 'today' && due > 0 && (
                <span aria-label={`${due} problems due for review`} className="ml-1.5 rounded-full border border-[rgb(var(--correct-rgb)/0.6)] px-1.5 text-[9px] text-[rgb(244_242_234/0.75)] dtab--on:text-[var(--color-correct-deep)]">
                  {due}
                </span>
              )}
            </button>
          ))}
      </nav>
    </header>
  );
}
