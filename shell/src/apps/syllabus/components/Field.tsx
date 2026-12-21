import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes, type ReactNode } from 'react';

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, children, className }: FieldProps) {
  return (
    <label className={`block ${className ?? ''}`}>
      <span className="f-label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-[color:var(--color-ink-faint)]">{hint}</span>}
    </label>
  );
}

export const FInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function FInput(props, ref) {
    const { className, ...inputProps } = props;
    return <input ref={ref} {...inputProps} className={`f-input${className ? ` ${className}` : ''}`} />;
  },
);

export const FSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function FSelect(props, ref) {
    const { className, ...selectProps } = props;
    return <select ref={ref} {...selectProps} className={`f-select${className ? ` ${className}` : ''}`} />;
  },
);

export const FTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function FTextarea(props, ref) {
    const { className, ...textareaProps } = props;
    return <textarea ref={ref} rows={3} {...textareaProps} className={`f-textarea${className ? ` ${className}` : ''}`} />;
  },
);
