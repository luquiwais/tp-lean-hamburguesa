import { useState, type FormEvent } from 'react';
import { Loader2, Pencil, Plus } from 'lucide-react';
import { cn } from 'cn';
import { onlyDigits, type AdminModifierGroup } from '@burger/shared';
import { InputField, TextAreaField } from '@/components/InputField';
import { Switch } from '@/components/Switch';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ApiError } from '@/lib/api';
import { formatARS } from '@/lib/format';
import { toast } from '@/lib/toast';
import { PageSpinner, PageTitle } from './AdminLayout';
import { useModifierGroups } from './catalogApi';
import { useCreateModifier, useSaveGroup, useUpdateModifier, type ModifierBody } from './groupsApi';

type Group = AdminModifierGroup;
type Option = Group['modifiers'][number];

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof ApiError ? err.message : fallback;

// La regla del grupo en castellano, igual que la ve el cliente.
function ruleLabel({ minSelect: min, maxSelect: max }: Pick<Group, 'minSelect' | 'maxSelect'>) {
  if (min === 0) return max === 1 ? 'Opcional · elige 1 como máximo' : `Opcional · hasta ${max}`;
  return min === max ? `Obligatorio · elige ${min}` : `Obligatorio · elige de ${min} a ${max}`;
}

const priceLabel = (delta: number) =>
  delta === 0 ? 'Sin cargo' : `${delta > 0 ? '+' : '−'} ${formatARS(Math.abs(delta))}`;

// /admin/opciones: las elecciones del personalizador (pan, acompañamiento,
// extras...). Se asignan a cada producto desde Productos.
export function ModifierGroupsPage() {
  const { data, isPending, isError, refetch } = useModifierGroups();
  const [editing, setEditing] = useState<Group | 'new' | null>(null);

  return (
    <>
      <PageTitle title="Opciones">
        <Button className="h-10 rounded-full" onClick={() => setEditing('new')}>
          <Plus className="size-4" aria-hidden />
          Nuevo grupo
        </Button>
      </PageTitle>
      <p className="-mt-3 mb-6 max-w-2xl text-sm text-ink-muted">
        Son las elecciones que aparecen al personalizar un producto (pan, acompañamiento, extras).
        Cada grupo se asigna a los productos desde la sección Productos.
      </p>

      {isPending ? (
        <PageSpinner />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <p className="font-semibold">No pudimos cargar las opciones.</p>
          <Button className="rounded-full" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      ) : data.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-ink-muted">
          Todavía no hay grupos. Creá el primero con "Nuevo grupo".
        </p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {data.map((g) => (
            <GroupCard key={g.id} group={g} onEdit={() => setEditing(g)} />
          ))}
        </div>
      )}

      <GroupSheet target={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function GroupCard({ group, onEdit }: { group: Group; onEdit: () => void }) {
  const [adding, setAdding] = useState(false);
  const required = group.minSelect > 0;

  return (
    <section
      aria-labelledby={`group-${group.id}`}
      className="flex flex-col gap-4 rounded-card bg-white p-5 shadow-sm ring-1 ring-line"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`group-${group.id}`} className="text-lg font-bold">
            {group.name}
          </h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-semibold',
                required ? 'bg-ink text-white' : 'bg-bone text-ink',
              )}
            >
              {ruleLabel(group)}
            </span>
            <span className="text-ink-muted">
              Se usa en {group.productCount} {group.productCount === 1 ? 'producto' : 'productos'}
            </span>
          </p>
          {group.description && <p className="mt-1 text-sm text-ink-muted">{group.description}</p>}
        </div>
        <Button variant="outline" size="sm" className="h-9 shrink-0 rounded-full" onClick={onEdit}>
          <Pencil className="size-3.5" aria-hidden />
          Editar grupo
        </Button>
      </div>

      <ul className="flex flex-col divide-y divide-line rounded-xl ring-1 ring-line">
        {group.modifiers.length === 0 && (
          <li className="px-3 py-4 text-center text-sm text-ink-muted">Sin opciones todavía.</li>
        )}
        {group.modifiers.map((m) => (
          <OptionRow key={m.id} option={m} />
        ))}
      </ul>

      {adding ? (
        <OptionForm
          groupId={group.id}
          nextSortOrder={(group.modifiers.at(-1)?.sortOrder ?? 0) + 10}
          onDone={() => setAdding(false)}
        />
      ) : (
        <Button
          variant="ghost"
          className="h-10 self-start rounded-full text-brand-700 hover:bg-brand-50 hover:text-brand-700"
          onClick={() => setAdding(true)}
        >
          <Plus className="size-4" aria-hidden />
          Agregar opción
        </Button>
      )}
    </section>
  );
}

function OptionRow({ option }: { option: Option }) {
  const update = useUpdateModifier();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (editing) {
    return (
      <li className="p-3">
        <OptionForm option={option} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className={cn('flex flex-col gap-1 px-3 py-2.5', !option.isAvailable && 'bg-bone/50')}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="group flex min-w-0 flex-1 flex-col items-start rounded text-left focus-visible:outline-2 focus-visible:outline-brand-600"
          aria-label={`Editar la opción ${option.name}`}
        >
          <span className="flex flex-wrap items-center gap-2 text-sm font-medium group-hover:text-brand-700">
            {option.name}
            <Pencil className="size-3 text-ink-muted group-hover:text-brand-700" aria-hidden />
            {option.isDefault && (
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                Marcada por defecto
              </span>
            )}
          </span>
          <span className="text-xs text-ink-muted tabular-nums">
            {priceLabel(option.priceDelta)}
            {option.maxQuantity > 1 && ` · hasta ${option.maxQuantity} unidades`}
          </span>
        </button>
        <span
          className={cn(
            'w-16 text-right text-xs font-semibold',
            option.isAvailable ? 'text-brand-700' : 'text-accent-700',
          )}
        >
          {option.isAvailable ? 'Disponible' : 'Agotada'}
        </span>
        <Switch
          checked={option.isAvailable}
          onCheckedChange={(isAvailable) => {
            setError(null);
            update.mutate(
              { id: option.id, body: { isAvailable } },
              {
                onSuccess: () => toast(`${option.name}: ${isAvailable ? 'disponible' : 'agotada'}`),
                onError: (err) => setError(errorMessage(err, 'No se pudo guardar.')),
              },
            );
          }}
          label={`${option.name} disponible`}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-accent-700">
          {error}
        </p>
      )}
    </li>
  );
}

// Alta (con groupId) o edición (con option) de una opción, en línea.
function OptionForm({
  option,
  groupId,
  nextSortOrder = 0,
  onDone,
}: {
  option?: Option;
  groupId?: string;
  nextSortOrder?: number;
  onDone: () => void;
}) {
  const create = useCreateModifier();
  const update = useUpdateModifier();
  const [name, setName] = useState(option?.name ?? '');
  // Admite un "-" adelante para descuentos (ej. "Sin pan" resta).
  const [price, setPrice] = useState(option ? String(option.priceDelta) : '0');
  const [maxQuantity, setMaxQuantity] = useState(String(option?.maxQuantity ?? 1));
  const [isDefault, setIsDefault] = useState(option?.isDefault ?? false);
  const [errors, setErrors] = useState<{
    name?: string;
    price?: string;
    max?: string;
    form?: string;
  }>({});
  const pending = create.isPending || update.isPending;
  const prefix = option?.id ?? `new-${groupId}`;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const priceDelta = Number(price);
    const max = Number(maxQuantity);
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Ingresá el nombre.';
    if (!/^-?\d+$/.test(price) || Math.abs(priceDelta) > 1_000_000) {
      next.price = 'Ingresá un monto en pesos (0 si no tiene costo).';
    }
    if (!Number.isInteger(max) || max < 1 || max > 10) next.max = 'Entre 1 y 10.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body: ModifierBody = {
      name: name.trim(),
      priceDelta,
      maxQuantity: max,
      isDefault,
      isAvailable: option?.isAvailable ?? true,
    };
    const onError = (err: unknown) => setErrors({ form: errorMessage(err, 'No se pudo guardar.') });
    if (option) {
      update.mutate(
        { id: option.id, body },
        {
          onSuccess: () => {
            toast(`Guardaste la opción ${body.name}`);
            onDone();
          },
          onError,
        },
      );
    } else if (groupId) {
      create.mutate(
        { groupId, body: { ...body, sortOrder: nextSortOrder } },
        {
          onSuccess: () => {
            toast(`Agregaste la opción ${body.name}`);
            onDone();
          },
          onError,
        },
      );
    }
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-3 rounded-xl bg-bone/60 p-3"
      aria-label={option ? `Editar ${option.name}` : 'Nueva opción'}
    >
      <InputField
        id={`${prefix}-name`}
        label="Nombre de la opción"
        placeholder="Ej.: Cheddar extra"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        error={errors.name}
        autoFocus
      />
      <div className="grid grid-cols-2 gap-3">
        <InputField
          id={`${prefix}-price`}
          label="Precio extra ($)"
          inputMode="numeric"
          value={price}
          onChange={(e) => {
            const v = e.target.value.trim();
            setPrice((v.startsWith('-') ? '-' : '') + onlyDigits(v).slice(0, 7));
          }}
          hint="0 si no cambia el precio"
          error={errors.price}
        />
        <InputField
          id={`${prefix}-max`}
          label="Puede pedir hasta"
          inputMode="numeric"
          value={maxQuantity}
          onChange={(e) => setMaxQuantity(onlyDigits(e.target.value).slice(0, 2))}
          hint="unidades (2 = permite pedir x2)"
          error={errors.max}
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(e) => setIsDefault(e.target.checked)}
          className="size-4 accent-brand-600"
        />
        Marcada por defecto (viene elegida al abrir el producto)
      </label>
      {errors.form && (
        <p role="alert" className="text-sm font-medium text-accent-700">
          {errors.form}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" className="h-10 rounded-full" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {option ? 'Guardar' : 'Agregar'}
        </Button>
        <Button type="button" variant="ghost" className="h-10 rounded-full" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function GroupSheet({ target, onClose }: { target: Group | 'new' | null; onClose: () => void }) {
  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        {target !== null && (
          <GroupForm
            key={target === 'new' ? 'new' : target.id}
            group={target === 'new' ? null : target}
            onDone={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function GroupForm({ group, onDone }: { group: Group | null; onDone: () => void }) {
  const save = useSaveGroup();
  const [name, setName] = useState(group?.name ?? '');
  const [description, setDescription] = useState(group?.description ?? '');
  const [required, setRequired] = useState((group?.minSelect ?? 0) > 0);
  const [max, setMax] = useState(String(group?.maxSelect ?? 1));
  const [min, setMin] = useState(String(Math.max(1, group?.minSelect ?? 1)));
  const [errors, setErrors] = useState<{
    name?: string;
    max?: string;
    min?: string;
    form?: string;
  }>({});

  const maxN = Number(max);
  const minN = required ? Number(min) : 0;
  const preview =
    Number.isInteger(maxN) && maxN >= 1 && minN <= maxN
      ? ruleLabel({ minSelect: minN, maxSelect: maxN })
      : null;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Ingresá el nombre.';
    if (!Number.isInteger(maxN) || maxN < 1 || maxN > 20) next.max = 'Entre 1 y 20.';
    if (required && (!Number.isInteger(minN) || minN < 1 || minN > 20)) {
      next.min = 'Entre 1 y 20.';
    } else if (required && !next.max && minN > maxN) {
      next.min = 'No puede ser mayor que el máximo.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    save.mutate(
      {
        id: group?.id ?? null,
        body: {
          name: name.trim(),
          description: description.trim(),
          minSelect: minN,
          maxSelect: maxN,
        },
      },
      {
        onSuccess: (saved) => {
          toast(group ? `Guardaste el grupo ${saved.name}` : `Creaste el grupo ${saved.name}`);
          onDone();
        },
        onError: (err) => setErrors({ form: errorMessage(err, 'No se pudo guardar el grupo.') }),
      },
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <SheetHeader className="border-b border-line">
        <SheetTitle className="font-display text-xl font-bold">
          {group ? `Editar ${group.name}` : 'Nuevo grupo de opciones'}
        </SheetTitle>
        <SheetDescription>
          {group
            ? 'Los cambios se ven al instante en el personalizador.'
            : 'Después agregale opciones y asignalo a los productos desde Productos.'}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        <InputField
          id="gf-name"
          label="Nombre del grupo"
          placeholder="Ej.: Elegí tu pan"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          error={errors.name}
        />
        <TextAreaField
          id="gf-description"
          label="Descripción (opcional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={200}
          hint="Se muestra debajo del título en el personalizador."
        />

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-bone/60 p-4">
          <span>
            <span className="block font-semibold">¿Es obligatorio elegir?</span>
            <span className="block text-sm text-ink-muted">
              Si lo es, el cliente no puede agregar el producto sin elegir.
            </span>
          </span>
          <Switch checked={required} onCheckedChange={setRequired} label="Es obligatorio elegir" />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <InputField
            id="gf-max"
            label="¿Cuántas puede elegir como máximo?"
            inputMode="numeric"
            value={max}
            onChange={(e) => setMax(onlyDigits(e.target.value).slice(0, 2))}
            error={errors.max}
          />
          {required && (
            <InputField
              id="gf-min"
              label="¿Cuántas como mínimo?"
              inputMode="numeric"
              value={min}
              onChange={(e) => setMin(onlyDigits(e.target.value).slice(0, 2))}
              error={errors.min}
            />
          )}
        </div>

        {preview && (
          <p className="rounded-xl border border-dashed border-line px-4 py-3 text-sm">
            El cliente va a ver: <strong>{preview}</strong>
          </p>
        )}

        {errors.form && (
          <p role="alert" className="text-sm font-medium text-accent-700">
            {errors.form}
          </p>
        )}
      </div>

      <SheetFooter className="border-t border-line">
        <Button type="submit" className="h-11 rounded-full" disabled={save.isPending}>
          {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {group ? 'Guardar cambios' : 'Crear grupo'}
        </Button>
      </SheetFooter>
    </form>
  );
}
