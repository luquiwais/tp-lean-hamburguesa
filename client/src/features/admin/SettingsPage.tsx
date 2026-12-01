import { useState, type FormEvent } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { onlyDigits, type AdminSettings, type SettingsUpdate } from '@burger/shared';
import { InputField } from '@/components/InputField';
import { Switch } from '@/components/Switch';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useSettings, useUpdateSettings } from './api';
import { PageSpinner, PageTitle } from './AdminLayout';

// /admin/local: estado del local, costos de envío, demora y auto-avance.
export function SettingsPage() {
  const { data, isPending, isError } = useSettings();
  return (
    <>
      <PageTitle title="Local" />
      {isPending ? (
        <PageSpinner />
      ) : isError ? (
        <p className="py-16 text-center font-semibold">No pudimos cargar la configuración.</p>
      ) : (
        <SettingsForm settings={data} />
      )}
    </>
  );
}

type Draft = {
  deliveryFee: string;
  minOrderDelivery: string;
  freeDelivery: boolean;
  freeDeliveryThreshold: string;
  etaMin: string;
  etaMax: string;
};

const toDraft = (s: AdminSettings): Draft => ({
  deliveryFee: String(s.deliveryFee),
  minOrderDelivery: String(s.minOrderDelivery),
  freeDelivery: s.freeDeliveryThreshold !== null,
  freeDeliveryThreshold: String(s.freeDeliveryThreshold ?? 35_000),
  etaMin: String(s.etaMin),
  etaMax: String(s.etaMax),
});

function SettingsForm({ settings }: { settings: AdminSettings }) {
  const update = useUpdateSettings();
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const num = (v: string) => Number(onlyDigits(v));
  const bind = (key: Exclude<keyof Draft, 'freeDelivery'>) => ({
    id: `st-${key}`,
    value: draft[key],
    error: errors[key],
    inputMode: 'numeric' as const,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setDraft((d) => ({ ...d, [key]: onlyDigits(e.target.value).slice(0, 8) })),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    setFormError(null);
    const next: typeof errors = {};
    if (!draft.deliveryFee) next.deliveryFee = 'Ingresá un monto (puede ser 0).';
    if (!draft.minOrderDelivery) next.minOrderDelivery = 'Ingresá un monto (puede ser 0).';
    if (draft.freeDelivery && !num(draft.freeDeliveryThreshold)) {
      next.freeDeliveryThreshold = 'Ingresá desde qué monto.';
    }
    const min = num(draft.etaMin);
    const max = num(draft.etaMax);
    if (min < 1 || min > 240) next.etaMin = 'Entre 1 y 240 minutos.';
    if (max < 1 || max > 240) next.etaMax = 'Entre 1 y 240 minutos.';
    else if (min > max) next.etaMax = 'No puede ser menor que la mínima.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body: SettingsUpdate = {
      deliveryFee: num(draft.deliveryFee),
      minOrderDelivery: num(draft.minOrderDelivery),
      freeDeliveryThreshold: draft.freeDelivery ? num(draft.freeDeliveryThreshold) : null,
      etaMin: min,
      etaMax: max,
    };
    update.mutate(body, {
      onSuccess: () => {
        setSaved(true);
        toast('Guardaste la configuración del local');
      },
      onError: (err) =>
        setFormError(err instanceof ApiError ? err.message : 'No se pudo guardar. Probá de nuevo.'),
    });
  }

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <section className="flex flex-col divide-y divide-line rounded-card bg-white shadow-sm ring-1 ring-line">
        <ToggleRow
          title="Local abierto"
          text="Si está cerrado, se puede ver el menú pero no confirmar pedidos."
          checked={settings.isOpen}
          onChange={(isOpen) =>
            update.mutate(
              { isOpen },
              { onSuccess: () => toast(isOpen ? 'Abriste el local' : 'Cerraste el local') },
            )
          }
        />
        <ToggleRow
          title="Auto-avance de pedidos (demo)"
          text="Cada 45 s los pedidos activos avanzan un paso solos. Nunca pisa un cambio manual."
          checked={settings.autoAdvance}
          onChange={(autoAdvance) =>
            update.mutate(
              { autoAdvance },
              {
                onSuccess: () =>
                  toast(autoAdvance ? 'Auto-avance prendido' : 'Auto-avance apagado'),
              },
            )
          }
        />
      </section>

      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-5 rounded-card bg-white p-5 shadow-sm ring-1 ring-line sm:p-6"
      >
        <h2 className="text-lg font-bold">Envío y demora</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField {...bind('deliveryFee')} label="Costo de envío ($)" />
          <InputField {...bind('minOrderDelivery')} label="Mínimo para delivery ($)" />
        </div>
        <div className="flex flex-col gap-3 rounded-xl bg-bone/60 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3 font-semibold">
            Envío gratis a partir de un monto
            <Switch
              checked={draft.freeDelivery}
              onCheckedChange={(freeDelivery) => setDraft((d) => ({ ...d, freeDelivery }))}
              label="Envío gratis a partir de un monto"
            />
          </label>
          {draft.freeDelivery && (
            <InputField {...bind('freeDeliveryThreshold')} label="Envío gratis desde ($)" />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField {...bind('etaMin')} label="Demora mínima (min)" />
          <InputField {...bind('etaMax')} label="Demora máxima (min)" />
        </div>
        {formError && (
          <p role="alert" className="text-sm font-medium text-accent-700">
            {formError}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button type="submit" className="h-11 rounded-full px-6" disabled={update.isPending}>
            {update.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Guardar cambios
          </Button>
          {saved && (
            <span
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700"
              role="status"
            >
              <Check className="size-4" aria-hidden />
              Guardado: ya se ve en el menú
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

function ToggleRow({
  title,
  text,
  checked,
  onChange,
}: {
  title: string;
  text: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 p-5">
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-ink-muted">{text}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} label={title} />
    </label>
  );
}
