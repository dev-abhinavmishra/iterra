import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { placeActive } from '../../active';
import { PlacePortal } from '../../portal';

/** A register panel drawn up over the deck — the app's only modal. */
export function Sheet({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // onClose is an inline closure at every call site — keep it in a ref so the
  // effect below can run once on mount instead of re-focusing on each render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first =
      ref.current?.querySelector<HTMLElement>('input, select, textarea') ??
      ref.current?.querySelector<HTMLElement>('button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (!placeActive("rhythm")) return;
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key !== 'Tab') return;
      const controls = Array.from(ref.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled), a[href]',
      ) ?? []).filter(control => control.getClientRects().length > 0);
      if (controls.length === 0) return;
      const firstControl = controls[0];
      const lastControl = controls[controls.length - 1];
      const active = document.activeElement;
      if (!ref.current?.contains(active) || active === (e.shiftKey ? firstControl : lastControl)) {
        e.preventDefault();
        (e.shiftKey ? lastControl : firstControl).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);

  /* Portal to the place root: rendered inside `.deck` (position: relative)
     an `absolute` sheet would cover only the card — dimming neither the
     chassis chrome nor the frame and leaving header buttons clickable. */
  return (
    <PlacePortal place="rhythm">
      <div className="sheet-backdrop" aria-hidden="true" />
      <div className="sheet-modal" role="dialog" aria-modal="true" aria-label={title}
        onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
        <div
          ref={ref}
          className="panel panel--in w-full p-5"
          style={{ maxWidth: wide ? 620 : 440, maxHeight: '88vh', overflowY: 'auto' }}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="disp text-lg" style={{ color: 'var(--color-ink)' }}>{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="rounded p-1 text-ink-soft transition-colors hover:bg-[rgb(var(--ink-rgb)/0.08)] hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </PlacePortal>
  );
}
