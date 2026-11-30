import type { ReactNode } from 'react';
import { CheckCircle2, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';

type Option<T extends string> = {
  value: T;
  title: string;
  detail?: ReactNode;
  Icon: LucideIcon;
};

type Props<T extends string> = {
  name: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
};

// Grupo de radios con forma de tarjeta grande (modalidad, medio de pago).
// Son <input type="radio"> reales: teclado y lectores de pantalla andan solos.
export function ChoiceCards<T extends string>({ name, label, value, onChange, options }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-3 sm:grid-cols-2">
      {options.map(({ value: v, title, detail, Icon }) => {
        const checked = v === value;
        return (
          <label
            key={v}
            className={cn(
              'relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600 has-[:focus-visible]:ring-offset-2',
              checked ? 'border-brand-600 bg-brand-50' : 'border-line bg-white hover:border-ink/25',
            )}
          >
            <input
              type="radio"
              name={name}
              value={v}
              checked={checked}
              onChange={() => onChange(v)}
              className="sr-only"
            />
            <span
              className={cn(
                'grid size-11 shrink-0 place-items-center rounded-full transition-colors',
                checked ? 'bg-brand-600 text-white' : 'bg-bone text-ink',
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col pr-6">
              <span className="font-semibold">{title}</span>
              {detail && <span className="text-sm text-ink-muted">{detail}</span>}
            </span>
            <CheckCircle2
              aria-hidden
              className={cn(
                'absolute top-3 right-3 size-5 text-brand-600 transition-all duration-200',
                checked ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
              )}
            />
          </label>
        );
      })}
    </div>
  );
}
