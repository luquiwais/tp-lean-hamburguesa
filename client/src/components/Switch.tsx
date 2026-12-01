import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from 'cn';

type Props = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Nombre accesible (si no hay un <label> asociado). */
  label?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
};

// Switch accesible (role="switch" de Radix): teclado y lectores de pantalla.
export function Switch({ checked, onCheckedChange, label, id, disabled, className }: Props) {
  return (
    <SwitchPrimitive.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand-600 data-[state=unchecked]:bg-ink/20',
        className,
      )}
    >
      <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </SwitchPrimitive.Root>
  );
}
