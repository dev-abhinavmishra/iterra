import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button, Dialog, type ButtonProps } from '../ui/primitives';

/* One look for every app settings panel: the same cards, hairlines, type
   scale, switches and controls as the main Settings page. App panels compose
   these parts so no tool brings its own chrome into Settings. */

const CARD = 'overflow-hidden rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)]';
const CONTROL =
  'h-10 w-full min-w-0 rounded-[5px] border border-[var(--color-line)] bg-[var(--color-sheet)] px-2.5 text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-faint)] focus:border-[var(--color-accent)] focus:outline-none sm:h-9';

/* Fixed stack, not the font-sans utility — each app overrides --font-sans
   on its own root, and Settings must read as one surface everywhere. */
const PANEL_FONT = '"Archivo", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

export function SettingsPanel({ children }: { children: ReactNode }) {
  return (
    <div className="w-full min-w-0 space-y-6 text-[var(--color-ink)]" style={{ fontFamily: PANEL_FONT }}>
      {children}
    </div>
  );
}

export function SettingsCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`${CARD} ${className}`}>{children}</div>;
}

export function SettingsRows({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`${CARD} divide-y divide-[var(--color-line)] ${className}`}>{children}</div>;
}

export function SettingsSection({ id, title, hint, action, children }: {
  id?: string;
  title: string;
  hint?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  const autoId = useId();
  const headingId = id ?? `settings-heading-${autoId}`;
  return (
    <section aria-labelledby={headingId}>
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1.5">
        <div className="min-w-0">
          {/* some apps style bare h2 with their display serif — pin the settings face */}
          <h2 id={headingId} style={{ fontFamily: PANEL_FONT }} className="text-[14px] font-semibold tracking-tight text-[var(--color-ink)]">{title}</h2>
          {hint && <p className="mt-0.5 text-[12px] leading-snug text-[var(--color-mute)]">{hint}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function SettingsRow({ title, hint, children, stacked = false, className = '' }: {
  title: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
  stacked?: boolean;
  className?: string;
}) {
  return (
    <div className={`px-4 py-3 ${stacked ? '' : 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5'} ${className}`}>
      <div className={stacked ? 'min-w-0' : 'min-w-0 flex-1 basis-48'}>
        <div className="text-[13px] font-medium text-[var(--color-ink)]">{title}</div>
        {hint && <p className="mt-0.5 text-[12px] leading-snug text-[var(--color-mute)]">{hint}</p>}
      </div>
      {children != null && <div className={stacked ? 'mt-2.5 min-w-0' : 'min-w-0 shrink-0'}>{children}</div>}
    </div>
  );
}

export function SettingsField({ label, hint, children, className = '' }: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-[12px] font-medium text-[var(--color-mute)]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] leading-snug text-[var(--color-faint)]">{hint}</span>}
    </label>
  );
}

export function SettingsInput({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROL} ${className}`} {...rest} />;
}

export function SettingsSelect({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${CONTROL} cursor-pointer ${className}`} {...rest}>
      {children}
    </select>
  );
}

export function SettingsTextarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full min-w-0 rounded-[5px] border border-[var(--color-line)] bg-[var(--color-sheet)] px-2.5 py-2 text-[13px] leading-relaxed text-[var(--color-ink)] placeholder:text-[var(--color-faint)] focus:border-[var(--color-accent)] focus:outline-none ${className}`}
      {...rest}
    />
  );
}

export function SettingsButton({ className = '', ...rest }: ButtonProps) {
  return <Button className={`min-h-10 sm:min-h-9 ${className}`} {...rest} />;
}

export function SettingsSwitch({ checked, onChange, label, disabled = false }: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        checked ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-line)]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-5 w-5 rounded-full bg-[var(--color-sheet)] shadow transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function SettingsSegmented<T extends string>({ value, options, onChange, label }: {
  value: T;
  options: Array<{ value: T; label: ReactNode }>;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-[6px] border border-[var(--color-line)] bg-[var(--color-sheet)] p-0.5">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={`min-h-9 rounded-[4px] px-3 text-[12.5px] font-medium transition-colors cursor-pointer sm:min-h-8 ${
              on
                ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                : 'text-[var(--color-mute)] hover:text-[var(--color-ink)]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsNote({ children, tone = 'mute', role, className = '' }: {
  children: ReactNode;
  tone?: 'mute' | 'ok' | 'bad';
  role?: 'status' | 'alert';
  className?: string;
}) {
  const toneCls =
    tone === 'bad' ? 'text-[var(--color-bad)]' : tone === 'ok' ? 'text-[var(--color-accent)]' : 'text-[var(--color-mute)]';
  return <p role={role} className={`text-[12px] leading-relaxed ${toneCls} ${className}`}>{children}</p>;
}

export function SettingsKbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-[var(--color-line)] bg-[var(--color-sheet-2)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--color-ink)]">
      {children}
    </kbd>
  );
}

export function SettingsActions({ children, align = 'start' }: { children: ReactNode; align?: 'start' | 'end' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 px-4 py-3 ${align === 'end' ? 'justify-end' : ''}`}>
      {children}
    </div>
  );
}

export function SettingsConfirm({ open, onClose, title, children, confirmLabel, cancelLabel = 'Cancel', onConfirm, danger = true }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  danger?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <p className="text-[12.5px] leading-relaxed text-[var(--color-mute)]">{children}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <SettingsButton onClick={onClose}>{cancelLabel}</SettingsButton>
        <SettingsButton variant={danger ? 'danger' : 'primary'} onClick={() => void onConfirm()}>
          {confirmLabel}
        </SettingsButton>
      </div>
    </Dialog>
  );
}

export function SettingsCollapsible({ title, hint, defaultOpen = false, children }: {
  title: string;
  hint?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <SettingsCard>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left hover:bg-[var(--color-sheet-hover)] cursor-pointer"
      >
        <ChevronRight
          className={`h-4 w-4 shrink-0 text-[var(--color-faint)] transition-transform ${open ? 'rotate-90' : ''}`}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium text-[var(--color-ink)]">{title}</span>
          {hint && <span className="mt-0.5 block text-[12px] leading-snug text-[var(--color-mute)]">{hint}</span>}
        </span>
      </button>
      {open && <div className="border-t border-[var(--color-line)] p-4">{children}</div>}
    </SettingsCard>
  );
}
