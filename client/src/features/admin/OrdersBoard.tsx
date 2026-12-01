import { useEffect, useState } from 'react';
import {
  BellRing,
  Bike,
  Check,
  ChefHat,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Loader2,
  PackageCheck,
  Phone,
  Store,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from 'cn';
import {
  nextStatusesFor,
  type CardBrand,
  type OrderDetail,
  type OrderStatus,
} from '@burger/shared';
import { Switch } from '@/components/Switch';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ApiError } from '@/lib/api';
import { formatARS, formatElapsed, formatTime } from '@/lib/format';
import { BRAND_LABEL } from '@/features/checkout/cardFormat';
import { STATUS_LABEL } from '@/features/orders/status';
import {
  useActiveOrders,
  useAdminOrder,
  useChangeStatus,
  useSettings,
  useUpdateSettings,
} from './api';
import { PageSpinner, PageTitle } from './AdminLayout';
import { StoreClosedBanner } from './StoreClosedBanner';
import { toast } from '@/lib/toast';

type Summary = NonNullable<ReturnType<typeof useActiveOrders>['data']>['items'][number];

const COLUMNS: {
  title: string;
  statuses: OrderStatus[];
  Icon: LucideIcon;
  tone: string; // ícono de la columna
  bg: string; // fondo de la columna
}[] = [
  {
    title: 'Nuevos',
    statuses: ['pending'],
    Icon: BellRing,
    tone: 'bg-accent-600 text-white',
    bg: 'bg-accent-600/5 ring-accent-600/20',
  },
  {
    title: 'Confirmados',
    statuses: ['confirmed'],
    Icon: ClipboardCheck,
    tone: 'bg-brand-100 text-brand-700',
    bg: 'bg-white/60 ring-line',
  },
  {
    title: 'En cocina',
    statuses: ['preparing'],
    Icon: ChefHat,
    tone: 'bg-[#fdf3e3] text-[#7a4b0c]',
    bg: 'bg-white/60 ring-line',
  },
  {
    title: 'Para entregar',
    statuses: ['on_the_way', 'ready_for_pickup'],
    Icon: Bike,
    tone: 'bg-brand-600 text-white',
    bg: 'bg-white/60 ring-line',
  },
];

// Texto del botón para avanzar a cada estado.
const ACTION: Partial<Record<OrderStatus, string>> = {
  confirmed: 'Confirmar',
  preparing: 'Pasar a cocina',
  on_the_way: 'Despachar',
  ready_for_pickup: 'Listo para retirar',
  delivered: 'Entregado',
};

const ACTION_ICON: Partial<Record<OrderStatus, LucideIcon>> = {
  confirmed: Check,
  preparing: ChefHat,
  on_the_way: Bike,
  ready_for_pickup: Store,
  delivered: PackageCheck,
};

const STOP: OrderStatus[] = ['cancelled', 'rejected'];

// Mismas transiciones que valida el back (nextStatusesFor de @burger/shared).
function actionsFor(status: OrderStatus, fulfillment: Summary['fulfillment']) {
  const next = nextStatusesFor(status, fulfillment);
  return {
    forward: next.find((s) => !STOP.includes(s)),
    stop:
      status === 'pending' && next.includes('rejected')
        ? 'rejected'
        : next.find((s) => s === 'cancelled'),
  } as { forward?: OrderStatus; stop?: OrderStatus };
}

// Re-render cada 30 s para el "hace N min".
function useNow(ms = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

// /admin/pedidos: vista de cocina en columnas, se actualiza cada 5 s.
export function OrdersBoard() {
  const { data, isPending, isError, refetch } = useActiveOrders();
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const change = useChangeStatus();
  const now = useNow();

  const move = (id: string, status: OrderStatus) => {
    setError(null);
    const number = data?.items.find((o) => o.id === id)?.orderNumber;
    change.mutate(
      { id, status },
      {
        onSuccess: () => toast(`Pedido #${number ?? ''}: ${STATUS_LABEL[status].toLowerCase()}`),
        onError: (err) =>
          setError(err instanceof ApiError ? err.message : 'No pudimos actualizar el pedido.'),
      },
    );
  };

  return (
    <>
      <StoreClosedBanner />
      <PageTitle title="Pedidos">
        <AutoAdvanceToggle />
      </PageTitle>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-accent-600/10 px-4 py-3 text-sm font-medium text-accent-700"
        >
          {error}
        </p>
      )}

      {isPending ? (
        <PageSpinner />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <p className="font-semibold">No pudimos cargar los pedidos.</p>
          <Button className="rounded-full" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 2xl:mx-0 2xl:grid 2xl:grid-cols-4 2xl:overflow-visible 2xl:px-0">
          {COLUMNS.map((col) => {
            const orders = data.items.filter((o) => col.statuses.includes(o.status));
            return (
              <section
                key={col.title}
                aria-label={col.title}
                className={cn(
                  'flex min-h-48 w-72 shrink-0 snap-start flex-col gap-3 rounded-2xl p-3 ring-1 2xl:w-auto',
                  col.bg,
                )}
              >
                <h2 className="flex items-center gap-2 px-1 text-sm font-semibold">
                  <span className={cn('grid size-8 place-items-center rounded-full', col.tone)}>
                    <col.Icon className="size-4" aria-hidden />
                  </span>
                  <span className="flex-1">{col.title}</span>
                  <span className="grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs text-white tabular-nums">
                    {orders.length}
                  </span>
                </h2>
                {orders.length === 0 ? (
                  <div className="grid flex-1 place-items-center rounded-xl border-2 border-dashed border-line/80 py-8">
                    <col.Icon className="size-6 text-line" aria-hidden />
                    <span className="sr-only">Sin pedidos</span>
                  </div>
                ) : (
                  orders.map((o) => (
                    <OrderCard
                      key={o.id}
                      order={o}
                      now={now}
                      onOpen={() => setSelected(o.id)}
                      onMove={(status) => move(o.id, status)}
                      busy={change.isPending && change.variables?.id === o.id}
                    />
                  ))
                )}
              </section>
            );
          })}
        </div>
      )}

      <OrderSheet id={selected} onClose={() => setSelected(null)} onMove={move} />
    </>
  );
}

function OrderCard({
  order,
  now,
  onOpen,
  onMove,
  busy,
}: {
  order: Summary;
  now: number;
  onOpen: () => void;
  onMove: (status: OrderStatus) => void;
  busy: boolean;
}) {
  const { forward, stop } = actionsFor(order.status, order.fulfillment);
  const minutes = Math.max(0, Math.floor((now - new Date(order.createdAt).getTime()) / 60_000));
  const late = minutes >= 30;
  const delivery = order.fulfillment === 'delivery';

  const isNew = order.status === 'pending';
  const NextIcon = forward ? ACTION_ICON[forward] : undefined;

  return (
    <article
      className={cn(
        'group/card relative flex flex-col gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 transition-shadow hover:shadow-md motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-left-2',
        isNew ? 'ring-2 ring-accent-600/60' : 'ring-line',
      )}
    >
      {/* Pedido nuevo: un pulso para que no pase desapercibido. */}
      {isNew && (
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-xl ring-2 ring-accent-600/40 motion-safe:animate-pulse"
        />
      )}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ver el detalle del pedido ${order.orderNumber}`}
        className="flex items-start gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <span
          className={cn(
            'grid size-11 shrink-0 place-items-center rounded-xl',
            delivery ? 'bg-brand-50 text-brand-700' : 'bg-[#efeaf8] text-[#5b3fa6]',
          )}
          title={delivery ? 'Delivery' : 'Retiro en el local'}
        >
          {delivery ? (
            <Bike className="size-5" aria-hidden />
          ) : (
            <Store className="size-5" aria-hidden />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="font-display text-xl leading-tight font-bold">
              #{order.orderNumber}
            </span>
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums',
                late ? 'bg-accent-600 text-white' : 'bg-bone text-ink-muted',
              )}
            >
              <Clock className="size-3" aria-hidden />
              {formatElapsed(minutes)}
            </span>
          </span>
          <span className="truncate text-sm font-medium">{order.customerName}</span>
          <span className="text-xs text-ink-muted tabular-nums">
            {order.itemCount} {order.itemCount === 1 ? 'producto' : 'productos'} ·{' '}
            {formatARS(order.total)}
          </span>
        </span>
        <ChevronRight
          className="mt-1 size-4 shrink-0 text-ink-muted transition-transform group-hover/card:translate-x-0.5"
          aria-hidden
        />
      </button>
      <div className="flex flex-col gap-1.5">
        {forward && (
          <Button
            size="sm"
            className="h-10 w-full rounded-full"
            disabled={busy}
            onClick={() => onMove(forward)}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              NextIcon && <NextIcon className="size-4" aria-hidden />
            )}
            {ACTION[forward]}
          </Button>
        )}
        {stop && <StopButton status={stop} disabled={busy} onConfirm={() => onMove(stop)} />}
      </div>
    </article>
  );
}

// Rechazar / cancelar en dos toques (sin confirm() del navegador).
function StopButton({
  status,
  disabled,
  onConfirm,
}: {
  status: OrderStatus;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  const label = status === 'rejected' ? 'Rechazar' : 'Cancelar';
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={disabled}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      className={cn(
        'h-9 rounded-full text-accent-700 hover:bg-accent-600/10 hover:text-accent-700',
        armed && 'bg-accent-600 text-white hover:bg-accent-700 hover:text-white',
      )}
    >
      {armed ? '¿Seguro?' : label}
    </Button>
  );
}

function AutoAdvanceToggle() {
  const { data } = useSettings();
  const update = useUpdateSettings();
  if (!data) return null;
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-full bg-white py-1.5 pr-2 pl-4 text-sm ring-1 ring-line">
      <Zap
        className={cn('size-4', data.autoAdvance ? 'text-brand-600' : 'text-ink-muted')}
        aria-hidden
      />
      <span>
        <span className="font-semibold">Auto-avance (demo)</span>
        <span className="hidden text-ink-muted sm:inline"> · un paso cada 45 s</span>
      </span>
      <Switch
        checked={data.autoAdvance}
        onCheckedChange={(autoAdvance) => update.mutate({ autoAdvance })}
        label="Auto-avance de pedidos"
      />
    </label>
  );
}

function OrderSheet({
  id,
  onClose,
  onMove,
}: {
  id: string | null;
  onClose: () => void;
  onMove: (id: string, status: OrderStatus) => void;
}) {
  const { data: order } = useAdminOrder(id);
  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        {order && order.id === id ? (
          <OrderSheetBody order={order} onMove={(s) => onMove(order.id, s)} />
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>Cargando pedido</SheetTitle>
              <SheetDescription className="sr-only">Un momento</SheetDescription>
            </SheetHeader>
            <PageSpinner />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function OrderSheetBody({
  order,
  onMove,
}: {
  order: OrderDetail;
  onMove: (s: OrderStatus) => void;
}) {
  const delivery = order.fulfillment === 'delivery';
  const { forward, stop } = actionsFor(order.status, order.fulfillment);
  const brand = BRAND_LABEL[(order.paymentBrand ?? 'other') as CardBrand] ?? 'Tarjeta';

  return (
    <>
      <SheetHeader className="border-b border-line">
        <SheetTitle className="font-display text-2xl font-bold">
          Pedido #{order.orderNumber}
        </SheetTitle>
        <SheetDescription>
          {STATUS_LABEL[order.status]} · {delivery ? 'Delivery' : 'Retiro en el local'} ·{' '}
          {formatTime(order.createdAt)}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-5 p-4 text-sm">
        <section className="flex flex-col gap-1">
          <h3 className="font-semibold">{order.customerName}</h3>
          <a
            href={`tel:${order.customerPhone.replace(/[^\d+]/g, '')}`}
            className="inline-flex items-center gap-1.5 text-brand-700 underline-offset-4 hover:underline"
          >
            <Phone className="size-3.5" aria-hidden />
            {order.customerPhone}
          </a>
          {delivery && order.address && (
            <p className="text-ink-muted">
              {order.address.street} {order.address.number}
              {order.address.apt && `, ${order.address.apt}`}
              {order.address.betweenStreets && ` · entre ${order.address.betweenStreets}`}
              {order.address.notes && ` · ${order.address.notes}`}
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-2 font-semibold">Para preparar</h3>
          <ul className="flex flex-col gap-3">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-ink text-xs font-bold text-white tabular-nums">
                  {item.quantity}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.productName}</p>
                  {item.modifiers.length > 0 && (
                    <ul className="text-ink-muted">
                      {item.modifiers.map((m, i) => (
                        <li key={i}>
                          {m.groupName}: {m.modifierName}
                          {m.quantity > 1 && ` ×${m.quantity}`}
                        </li>
                      ))}
                    </ul>
                  )}
                  {item.notes && (
                    <p className="mt-1 rounded-md bg-[#fdf3e3] px-2 py-1 text-[#7a4b0c]">
                      “{item.notes}”
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {order.notes && (
            <p className="mt-3 rounded-lg bg-[#fdf3e3] px-3 py-2 text-[#7a4b0c]">
              <strong>Aclaración del pedido:</strong> {order.notes}
            </p>
          )}
        </section>

        <section className="flex flex-col gap-1 border-t border-line pt-4">
          <p className="flex justify-between">
            <span className="text-ink-muted">Total</span>
            <strong className="tabular-nums">{formatARS(order.total)}</strong>
          </p>
          <p className="text-ink-muted">
            {order.paymentMethod === 'card'
              ? `Pagado con ${brand} ···· ${order.paymentLast4} (simulado)`
              : order.cashAmount
                ? `Efectivo: paga con ${formatARS(order.cashAmount)}, llevar ${formatARS(order.cashAmount - order.total)} de vuelto`
                : 'Efectivo, paga justo'}
          </p>
        </section>

        <section className="border-t border-line pt-4">
          <h3 className="mb-2 font-semibold">Historial</h3>
          <ol className="flex flex-col gap-1.5">
            {order.history.map((h, i) => (
              <li key={i} className="flex items-start justify-between gap-3">
                <span className="min-w-0 break-words">
                  {STATUS_LABEL[h.status]}
                  {h.note && <span className="text-ink-muted"> · {h.note}</span>}
                </span>
                <time className="shrink-0 text-ink-muted tabular-nums">
                  {formatTime(h.changedAt)}
                </time>
              </li>
            ))}
          </ol>
        </section>

        {(forward || stop) && (
          <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-line bg-white p-4">
            {forward && (
              <Button className="h-11 flex-1 rounded-full" onClick={() => onMove(forward)}>
                {ACTION[forward]}
              </Button>
            )}
            {stop && <StopButton status={stop} disabled={false} onConfirm={() => onMove(stop)} />}
          </div>
        )}
      </div>
    </>
  );
}
