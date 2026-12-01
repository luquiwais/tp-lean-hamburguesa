import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from 'cn';
import { BADGES, onlyDigits, type AdminProduct, type Badge } from '@burger/shared';
import { BadgePill } from '@/components/BadgePill';
import { InputField, TextAreaField, inputClass } from '@/components/InputField';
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
import { toast } from '@/lib/toast';
import { useAdminCategories } from './api';
import {
  useModifierGroups,
  useSaveProduct,
  useSetProductActive,
  type ProductBody,
} from './catalogApi';

type Props = {
  /** null = cerrado; 'new' = alta; un producto = edición. */
  target: AdminProduct | 'new' | null;
  onClose: () => void;
};

export function ProductFormSheet({ target, onClose }: Props) {
  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        {target !== null && (
          <ProductForm
            key={target === 'new' ? 'new' : target.id}
            product={target === 'new' ? null : target}
            onDone={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

// Baja lógica en dos toques (sale del menú, los pedidos viejos lo conservan)
// o reactivación de un producto dado de baja.
function ActiveToggle({ product, onDone }: { product: AdminProduct; onDone: () => void }) {
  const setActive = useSetProductActive();
  const [armed, setArmed] = useState(false);
  if (!product.isActive) {
    return (
      <Button
        type="button"
        variant="outline"
        className="h-11 rounded-full"
        disabled={setActive.isPending}
        onClick={() =>
          setActive.mutate(
            { id: product.id, active: true },
            {
              onSuccess: () => {
                toast(`${product.name} vuelve a estar en el menú`);
                onDone();
              },
            },
          )
        }
      >
        Reactivar
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      disabled={setActive.isPending}
      onClick={() =>
        armed
          ? setActive.mutate(
              { id: product.id, active: false },
              {
                onSuccess: () => {
                  toast(`${product.name} dado de baja: ya no aparece en el menú`);
                  onDone();
                },
              },
            )
          : setArmed(true)
      }
      onBlur={() => setArmed(false)}
      className={cn(
        'h-11 rounded-full text-accent-700 hover:bg-accent-600/10 hover:text-accent-700',
        armed && 'bg-accent-600 text-white hover:bg-accent-700 hover:text-white',
      )}
    >
      {armed ? '¿Dar de baja?' : 'Dar de baja'}
    </Button>
  );
}

type Errors = Partial<Record<'name' | 'categoryId' | 'basePrice' | 'form', string>>;

function ProductForm({ product, onDone }: { product: AdminProduct | null; onDone: () => void }) {
  const categories = useAdminCategories();
  const groups = useModifierGroups();
  const save = useSaveProduct();
  const [name, setName] = useState(product?.name ?? '');
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(product ? String(product.basePrice) : '');
  const [type, setType] = useState<'simple' | 'combo'>(product?.type ?? 'simple');
  const [badges, setBadges] = useState<Badge[]>(product?.badges ?? []);
  const [isAvailable, setAvailable] = useState(product?.isAvailable ?? true);
  const [groupIds, setGroupIds] = useState<string[]>(product?.modifierGroupIds ?? []);
  const [errors, setErrors] = useState<Errors>({});

  const toggleBadge = (b: Badge) =>
    setBadges((list) => (list.includes(b) ? list.filter((x) => x !== b) : [...list, b]));
  // El orden de los grupos es el orden en que se tildan (así se muestran).
  const toggleGroup = (id: string) =>
    setGroupIds((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = 'Ingresá el nombre.';
    if (!categoryId) next.categoryId = 'Elegí una categoría.';
    const basePrice = Number(onlyDigits(price));
    if (!price || basePrice > 10_000_000) next.basePrice = 'Ingresá un precio válido.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body: ProductBody = {
      categoryId,
      name: name.trim(),
      description: description.trim(),
      basePrice,
      type,
      badges,
      isAvailable,
      modifierGroupIds: groupIds,
    };
    save.mutate(
      { id: product?.id ?? null, body },
      {
        onSuccess: (saved) => {
          toast(product ? `Guardaste los cambios de ${saved.name}` : `Creaste ${saved.name}`);
          onDone();
        },
        onError: (err) =>
          setErrors({
            form: err instanceof ApiError ? err.message : 'No se pudo guardar. Probá de nuevo.',
          }),
      },
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <SheetHeader className="border-b border-line">
        <SheetTitle className="font-display text-xl font-bold">
          {product ? `Editar ${product.name}` : 'Nuevo producto'}
        </SheetTitle>
        <SheetDescription>
          {product
            ? 'Los cambios se ven al instante en el menú.'
            : 'La URL se genera sola a partir del nombre.'}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        <InputField
          id="pf-name"
          label="Nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          error={errors.name}
        />
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-category" className="text-sm font-semibold">
              Categoría
            </label>
            <select
              id="pf-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-invalid={errors.categoryId ? true : undefined}
              className={cn(inputClass, 'h-12')}
            >
              <option value="">Elegí una</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {!c.isActive && ' (oculta)'}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="text-sm font-medium text-accent-700">{errors.categoryId}</p>
            )}
          </div>
          <InputField
            id="pf-price"
            label="Precio ($)"
            inputMode="numeric"
            value={price}
            onChange={(e) => setPrice(onlyDigits(e.target.value).slice(0, 8))}
            error={errors.basePrice}
          />
        </div>
        <TextAreaField
          id="pf-description"
          label="Descripción"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={500}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-semibold">Tipo</legend>
          <div className="flex gap-2">
            {(['simple', 'combo'] as const).map((t) => (
              <label
                key={t}
                className={cn(
                  'flex h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold ring-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600',
                  type === t ? 'bg-ink text-white ring-ink' : 'bg-white ring-line',
                )}
              >
                <input
                  type="radio"
                  name="pf-type"
                  value={t}
                  checked={type === t}
                  onChange={() => setType(t)}
                  className="sr-only"
                />
                {t === 'simple' ? 'Simple' : 'Combo'}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Etiquetas</legend>
          <div className="flex flex-wrap gap-2">
            {BADGES.map((b) => (
              <label
                key={b}
                className={cn(
                  'cursor-pointer rounded-full p-0.5 ring-2 transition-all has-[:focus-visible]:ring-brand-600',
                  badges.includes(b) ? 'ring-ink' : 'opacity-50 ring-transparent hover:opacity-80',
                )}
              >
                <input
                  type="checkbox"
                  checked={badges.includes(b)}
                  onChange={() => toggleBadge(b)}
                  className="sr-only"
                />
                <BadgePill badge={b} />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Opciones del personalizador</legend>
          <p className="mb-2 text-sm text-ink-muted">Se muestran en el orden en que las tildás.</p>
          {groups.isPending ? (
            <div className="h-24 animate-pulse rounded-xl bg-bone" />
          ) : (
            <ul className="flex flex-col divide-y divide-line rounded-xl ring-1 ring-line">
              {groups.data?.map((g) => {
                const index = groupIds.indexOf(g.id);
                return (
                  <li key={g.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
                      <input
                        type="checkbox"
                        checked={index >= 0}
                        onChange={() => toggleGroup(g.id)}
                        className="size-4 accent-brand-600"
                      />
                      <span className="flex-1">
                        <span className="font-medium">{g.name}</span>
                        <span className="block text-xs text-ink-muted">
                          {g.minSelect > 0 ? `Obligatorio · elegí ${g.minSelect}` : 'Opcional'} ·{' '}
                          {g.modifiers.length} opciones
                        </span>
                      </span>
                      {index >= 0 && (
                        <span className="grid size-6 place-items-center rounded-full bg-ink text-xs font-bold text-white tabular-nums">
                          {index + 1}
                        </span>
                      )}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </fieldset>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-bone/60 p-4">
          <span className="font-semibold">Disponible</span>
          <Switch checked={isAvailable} onCheckedChange={setAvailable} label="Disponible" />
        </label>

        {errors.form && (
          <p role="alert" className="text-sm font-medium text-accent-700">
            {errors.form}
          </p>
        )}
      </div>

      <SheetFooter className="flex-row gap-2 border-t border-line">
        {product && <ActiveToggle product={product} onDone={onDone} />}
        <Button type="submit" className="h-11 flex-1 rounded-full" disabled={save.isPending}>
          {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {product ? 'Guardar cambios' : 'Crear producto'}
        </Button>
      </SheetFooter>
    </form>
  );
}
