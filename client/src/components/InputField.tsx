import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cn } from 'cn';

// Estilo común de inputs y textareas (login, checkout, admin).
export const inputClass =
  'w-full rounded-xl border border-line bg-white px-4 text-base transition-shadow outline-none placeholder:text-ink-muted/60 focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15 aria-invalid:border-accent-600 aria-invalid:focus-visible:ring-accent-600/15';

type FieldShellProps = {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: (describedBy: string | undefined) => ReactNode;
};

// Label + control + error/ayuda, con aria-describedby armado.
function FieldShell({ id, label, error, hint, className, children }: FieldShellProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children(describedBy || undefined)}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-accent-700">
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </div>
      )}
    </div>
  );
}

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  /** Botón dentro del input, a la derecha (ej. mostrar contraseña). */
  trailing?: ReactNode;
  /** Clases del contenedor (para ubicarlo en una grilla). */
  wrapperClassName?: string;
};

export function InputField({
  id,
  label,
  error,
  hint,
  trailing,
  className,
  wrapperClassName,
  ...input
}: InputFieldProps) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={wrapperClassName}>
      {(describedBy) => (
        <div className="relative">
          <input
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(inputClass, 'h-12', trailing && 'pr-12', className)}
            {...input}
          />
          {trailing && (
            <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>
          )}
        </div>
      )}
    </FieldShell>
  );
}

type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  wrapperClassName?: string;
};

export function TextAreaField({
  id,
  label,
  error,
  hint,
  className,
  wrapperClassName,
  ...textarea
}: TextAreaFieldProps) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} className={wrapperClassName}>
      {(describedBy) => (
        <textarea
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, 'resize-none py-3', className)}
          {...textarea}
        />
      )}
    </FieldShell>
  );
}
