import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Frame-bound overlay host. `absolute inset-0` overlays resolve against the
 * nearest *positioned* ancestor — a `relative` card or view root would
 * hijack them, so a "modal" could dim only one panel while the app's chrome
 * stayed clickable. `.it-place-<id>` roots are deliberately unpositioned,
 * so overlays portaled there still resolve against the terrain frame —
 * exactly the contract `fixed` → `absolute` was meant to give them. Falls
 * back to <body> (viewport-bound) when no place root exists.
 */
export function usePlaceRoot(place: string): HTMLElement | null {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // A keep-alive app and its settings can both have a place root. Do not
    // mount a settings dialog into the hidden copy of the app.
    const visible = [...document.querySelectorAll<HTMLElement>(`.it-place-${place}`)].find((root) => {
      for (let node: HTMLElement | null = root; node; node = node.parentElement) {
        if (node.hidden || node.style.display === 'none' || node.getAttribute('aria-hidden') === 'true') return false;
      }
      return true;
    }) ?? null;
    if (visible !== el) setEl(visible);
  }, [place, el]);
  return el;
}

export function PlacePortal({ place, children }: { place: string; children: ReactNode }) {
  const host = usePlaceRoot(place);
  return createPortal(children, host ?? document.body);
}
