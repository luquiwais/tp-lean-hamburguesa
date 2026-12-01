import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router';
import { Check, X } from 'lucide-react';
import { cn } from 'cn';
import {
  MAX_ITEM_QUANTITY,
  defaultSelections,
  unitPrice,
  validateSelections,
  type ModifierGroup,
  type ProductDetail,
  type Selection,
} from '@burger/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { BadgePill } from '@/components/BadgePill';
import { QuantityStepper } from '@/components/QuantityStepper';
import { ProductIllustration } from '@/features/illustrations/ProductIllustration';
import { ApiError } from '@/lib/api';
import { formatARS } from '@/lib/format';
import { RESPONSIVE_DIALOG } from '@/lib/overlay';
import { useCloseOverlay } from '@/lib/useCloseOverlay';
import { useProduct } from '@/features/menu/queries';
import { useCart, type CartItem } from '@/features/cart/store';
import { removalApplies } from './removals';

// Ruta /menu/:slug (y /menu/:slug?edit=<línea> para editar un ítem del carrito).
export function ProductCustomizer() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const { data: product, isPending, error, refetch } = useProduct(slug);
  const item = useCart((s) => s.items.find((i) => i.id === params.get('edit')));
  const close = useCloseOverlay();

  // Sin el producto (404 = inexistente o dado de baja, 400 = slug inválido) se
  // vuelve al menú. Si falla por red o por el server, se ofrece reintentar.
  if (error instanceof ApiError && error.status < 500) return <Navigate to="/" replace />;
  if (error) {
    return <CustomizerFallback onClose={close} onRetry={() => void refetch()} />;
  }
  if (isPending) return <CustomizerFallback onClose={close} />;
  if (!product) return <Navigate to="/" replace />;
  const editing = item?.productId === product.id ? item : undefined;

  return (
    <Customizer
      key={`${product.id}-${editing?.id ?? 'nuevo'}`}
      product={product}
      editing={editing}
      onClose={close}
    />
  );
}

type Qty = Record<string, number>;

const toQty = (selections: Selection[]): Qty =>
  Object.fromEntries(selections.map((s) => [s.modifierId, s.quantity]));

// Marco del personalizador (lo comparte el skeleton para que no "salte").
// Mobile: bottom sheet con la ilustración arriba (alto acotado, fuera del
// scroll) y las opciones scrolleando debajo. Desktop: modal ancho en dos
// columnas, ilustración a la izquierda y opciones con scroll propio.
const FRAME = cn(RESPONSIVE_DIALOG, 'sm:max-w-xl md:h-[min(88dvh,720px)] md:max-w-5xl');
const BODY = 'flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]';
const ILLUSTRATION =
  'relative h-[36dvh] max-h-80 min-h-52 shrink-0 overflow-hidden border-b border-line bg-bone bg-[radial-gradient(circle_at_50%_55%,#ffffff_0%,transparent_65%)] md:h-full md:max-h-none md:border-r md:border-b-0';

// Mismo marco que el personalizador, para que el modal no "salte" al llegar
// los datos: skeleton mientras carga, o el error con reintentar.
function CustomizerFallback({ onClose, onRetry }: { onClose: () => void; onRetry?: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        aria-busy={!onRetry || undefined}
        className={cn(FRAME, 'max-sm:min-h-[70dvh]')}
      >
        {onRetry ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <DialogTitle className="text-lg font-semibold">
              No pudimos cargar el producto
            </DialogTitle>
            <DialogDescription>Revisá tu conexión y probá de nuevo.</DialogDescription>
            <div className="flex gap-2">
              <Button variant="outline" className="rounded-full" onClick={onClose}>
                Volver al menú
              </Button>
              <Button className="rounded-full" onClick={onRetry}>
                Reintentar
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogTitle className="sr-only">Cargando el producto</DialogTitle>
            <DialogDescription className="sr-only">Un momento...</DialogDescription>
            <div className={BODY}>
              <div className={cn(ILLUSTRATION, 'animate-pulse')} />
              <div className="flex flex-col gap-3 p-5 md:pt-6">
                <div className="h-7 w-2/3 animate-pulse rounded-lg bg-bone" />
                <div className="h-4 w-full animate-pulse rounded bg-bone" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-bone" />
                <div className="mt-4 h-24 animate-pulse rounded-xl bg-bone" />
                <div className="h-24 animate-pulse rounded-xl bg-bone" />
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

type CustomizerProps = { product: ProductDetail; editing?: CartItem; onClose: () => void };

function Customizer({ product, editing, onClose }: CustomizerProps) {
  const add = useCart((s) => s.add);
  const update = useCart((s) => s.update);
  const [qty, setQty] = useState<Qty>(() =>
    toQty(editing?.selections ?? defaultSelections(product)),
  );
  const [quantity, setQuantity] = useState(editing?.quantity ?? 1);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [showErrors, setShowErrors] = useState(false);

  // Solo modificadores que existen hoy en el producto, en el orden del menú.
  const selections: Selection[] = product.modifierGroups.flatMap((g) =>
    g.modifiers.flatMap((m) => {
      const quantity = qty[m.id] ?? 0;
      return quantity > 0 ? [{ modifierId: m.id, quantity }] : [];
    }),
  );
  const issues = validateSelections(product, selections);
  const total = unitPrice(product, selections) * quantity;
  // "Quitar ingredientes" solo con lo que este producto lleva (ver removals.ts).
  // Lo ya elegido (al editar un ítem del carrito) se sigue mostrando.
  const visibleGroups = product.modifierGroups
    .map((g) => ({
      ...g,
      modifiers: g.modifiers.filter((m) => (qty[m.id] ?? 0) > 0 || removalApplies(product, m.name)),
    }))
    .filter((g) => g.modifiers.length > 0);
  // Lo elegido, por nombre, para la ilustración (solo cambia al tocar opciones:
  // la cantidad o las notas no vuelven a animar el dibujo).
  const choices = useMemo(
    () =>
      product.modifierGroups.flatMap((g) =>
        g.modifiers.flatMap((m) => {
          const n = qty[m.id] ?? 0;
          return n > 0 ? [{ name: m.name, quantity: n }] : [];
        }),
      ),
    [product, qty],
  );

  function submit() {
    if (issues.length > 0) {
      setShowErrors(true);
      const groupId = issues.find((i) => i.groupId)?.groupId;
      document.getElementById(`group-${groupId}`)?.scrollIntoView({ block: 'center' });
      return;
    }
    const next = {
      productId: product.id,
      productSlug: product.slug,
      quantity,
      selections,
      notes: notes.trim(),
    };
    if (editing) update(editing.id, next);
    else add(next);
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className={FRAME}>
        <DialogClose className="absolute top-3 right-3 z-20 grid size-10 place-items-center rounded-full bg-white/90 text-ink shadow-md ring-1 ring-line transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-brand-600">
          <X className="size-5" aria-hidden />
          <span className="sr-only">Cerrar</span>
        </DialogClose>
        <div className={BODY}>
          {/* Siempre la ilustración, siempre a la vista: el producto "explota" y
              al tocar una opción esa capa entra o sale sin tener que scrollear.
              Mobile: arriba con alto acotado. Desktop: columna izquierda. */}
          <div className={ILLUSTRATION}>
            <ProductIllustration
              product={product}
              choices={choices}
              mode="exploded"
              className="px-3 pt-4 pb-3 md:px-6 md:py-8"
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain motion-safe:scroll-smooth">
              <div className="flex flex-col gap-2 px-5 pt-5 pb-4 md:pt-6 md:pr-16">
                <DialogTitle className="font-display text-2xl font-bold">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="text-base text-ink-muted">
                  {product.description}
                </DialogDescription>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold tabular-nums">{formatARS(product.basePrice)}</span>
                  {product.badges.map((badge) => (
                    <BadgePill key={badge} badge={badge} />
                  ))}
                </div>
              </div>

              {visibleGroups.map((group) => (
                <GroupField
                  key={group.id}
                  group={group}
                  qty={qty}
                  setQty={setQty}
                  error={
                    showErrors ? issues.find((i) => i.groupId === group.id)?.message : undefined
                  }
                />
              ))}

              <div className="border-t border-line px-5 py-4">
                <label htmlFor="item-notes" className="font-semibold">
                  Aclaraciones para la cocina
                </label>
                <textarea
                  id="item-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={140}
                  rows={2}
                  placeholder={notesPlaceholder(product)}
                  className="mt-2 w-full resize-none rounded-xl border border-line px-3 py-2 text-sm outline-none focus-visible:border-brand-600 focus-visible:ring-2 focus-visible:ring-brand-600/20"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 border-t border-line bg-white p-4">
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                min={1}
                max={MAX_ITEM_QUANTITY}
                label="una unidad"
              />
              {/* aria-disabled (no disabled) para que el click lleve al grupo que falta. */}
              <Button
                size="lg"
                onClick={submit}
                disabled={!product.isAvailable}
                aria-disabled={issues.length > 0 || undefined}
                className="h-12 flex-1 rounded-full text-base aria-disabled:opacity-50"
              >
                {product.isAvailable
                  ? `${editing ? 'Guardar' : 'Agregar'} ${quantity} · ${formatARS(total)}`
                  : 'Agotado'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ruleLabel({ minSelect: min, maxSelect: max }: ModifierGroup) {
  if (min === 0) return max === 1 ? 'Opcional' : `Opcional · Hasta ${max}`;
  return min === max ? `Obligatorio · Elegí ${min}` : `Obligatorio · Elegí de ${min} a ${max}`;
}

type GroupProps = {
  group: ModifierGroup;
  qty: Qty;
  setQty: Dispatch<SetStateAction<Qty>>;
  error?: string;
};

// Un grupo de modificadores. Control según la regla: radio (obligatorio de 1),
// checkbox (el resto) o stepper (modificadores con maxQuantity > 1).
function GroupField({ group, qty, setQty, error }: GroupProps) {
  const count = group.modifiers.reduce((n, m) => n + (qty[m.id] ?? 0), 0);
  const single = group.maxSelect === 1;
  const radio = single && group.minSelect === 1;
  const done = group.minSelect > 0 && count >= group.minSelect && count <= group.maxSelect;
  const titleId = `group-${group.id}-title`;

  // En grupos de una sola opción, elegir una reemplaza a la anterior.
  const set = (id: string, value: number) =>
    setQty((prev) => {
      const next = { ...prev };
      if (single) for (const m of group.modifiers) delete next[m.id];
      if (value > 0) next[id] = value;
      else delete next[id];
      return next;
    });

  return (
    <div
      id={`group-${group.id}`}
      role={radio ? 'radiogroup' : 'group'}
      aria-labelledby={titleId}
      className={cn('border-t border-line px-5 py-5 transition-colors', error && 'bg-accent-600/5')}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id={titleId} className="font-semibold">
            {group.name}
          </h3>
          <p className={cn('text-sm', error ? 'font-medium text-accent-700' : 'text-ink-muted')}>
            {error ?? ruleLabel(group)}
          </p>
          {group.description && <p className="text-sm text-ink-muted">{group.description}</p>}
        </div>
        {done && (
          <span className="flex items-center gap-1 text-sm font-semibold text-brand-700">
            <Check className="size-4" aria-hidden />
            Listo
          </span>
        )}
      </div>

      <ul className="mt-2">
        {group.modifiers.map((m) => {
          const value = qty[m.id] ?? 0;
          const price = m.priceDelta !== 0 && (
            <span className="text-sm text-ink-muted tabular-nums">
              {m.priceDelta > 0 ? '+' : '−'} {formatARS(Math.abs(m.priceDelta))}
            </span>
          );
          const soldOut = !m.isAvailable && (
            <span className="ml-2 text-xs font-semibold text-accent-700">Agotado</span>
          );

          if (m.maxQuantity > 1) {
            const room = group.maxSelect - count;
            return (
              <li key={m.id} className="flex min-h-12 items-center gap-3 py-1.5">
                <span className="flex flex-1 flex-col">
                  <span>
                    {m.name}
                    {soldOut}
                  </span>
                  {price}
                </span>
                <QuantityStepper
                  value={value}
                  onChange={(n) => set(m.id, n)}
                  min={0}
                  max={m.isAvailable ? Math.min(m.maxQuantity, value + room) : value}
                  label={m.name}
                />
              </li>
            );
          }

          // Un agotado ya elegido (al editar) se puede destildar, no tildar.
          const disabled = value === 0 && (!m.isAvailable || (!single && count >= group.maxSelect));
          return (
            <li key={m.id}>
              <label
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-3 py-1.5',
                  disabled && 'cursor-not-allowed opacity-50',
                )}
              >
                <input
                  type={radio ? 'radio' : 'checkbox'}
                  name={group.id}
                  checked={value > 0}
                  disabled={disabled}
                  onChange={(e) => set(m.id, e.target.checked ? 1 : 0)}
                  className="size-5 shrink-0 accent-brand-600"
                />
                <span className="flex-1">
                  {m.name}
                  {soldOut}
                </span>
                {price}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Ejemplo de aclaración acorde al producto (no "la carne bien cocida" en un milkshake).
function notesPlaceholder({ categorySlug, type }: ProductDetail) {
  if (categorySlug === 'hamburguesas' || type === 'combo') return 'Ej.: la carne bien cocida';
  if (categorySlug === 'bebidas') return 'Ej.: sin hielo';
  if (categorySlug === 'postres') return 'Ej.: sin salsa';
  return 'Ej.: sin sal';
}
