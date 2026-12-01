import { useEffect, useState } from 'react';
import { Bike, Clock, Loader2, Phone, Store, Zap } from 'lucide-react';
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
import { formatARS, formatTime } from '@/lib/format';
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

type Summary = NonNullable<ReturnType<typeof useActiveOrders>['data']>['items'][number];

const COLUMNS: { title: string; statuses: OrderStatus[] }[] = [
  { title: 'Nuevos', statuses: ['pending'] },
  { title: 'Confirmados', statuses: ['confirmed'] },
  { title: 'En cocina', statuses: ['preparing'] },
  { title: 'En camino / para retirar', statuses: ['on_the_way', 'ready_for_pickup'] },
];

// Texto del botón para avanzar a cada estado.
const ACTION: Partial<Record<OrderStatus, string>> = {
  confirmed: 'Confirmar',
  preparing: 'Pasar a cocina',
  on_the_way: 'Despachar',
  ready_for_pickup: 'Listo para retirar',
  delivered: 'Entregado',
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
    change.mutate(
      { id, status },
      {
        onError: (err) =>
          setError(err instanceof ApiError ? err.message : 'No pudimos actualizar el pedido.'),
      },
    );
  };

  return (
    <>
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
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
          {COLUMNS.map((col) => {
            const orders = data.items.filter((o) => col.statuses.includes(o.status));
            return (
              <section
                key={col.title}
                aria-label={col.title}
                className="flex w-72 shrink-0 snap-start flex-col gap-3 rounded-2xl bg-white/60 p-3 ring-1 ring-line lg:w-auto"
              >
                <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
                  {col.title}
                  <span className="grid min-w-6 place-items-center rounded-full bg-ink px-1.5 text-xs text-white tabular-nums">
                    {orders.length}
                  </span>
                </h2>
                {orders.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-sm text-ink-muted">
                    Sin pedidos
                  </p>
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

  return (
    <article className="flex flex-col gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-line motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-left-2">
      <button
        type="button"
        onClick={onOpen}
        className="flex flex-col gap-1 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="font-display text-lg font-bold">#{order.orderNumber}</span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums',
              late ? 'bg-accent-600/10 text-accent-700' : 'bg-bone text-ink-muted',
            )}
          >
            <Clock className="size-3" aria-hidden />
            {minutes === 0 ? 'recién' : `${minutes} min`}
          </span>
        </span>
        <span className="truncate text-sm font-medium">{order.customerName}</span>
        <span className="flex items-center gap-1.5 text-xs text-ink-muted">
          {delivery ? (
            <Bike className="size-3.5" aria-hidden />
          ) : (
            <Store className="size-3.5" aria-hidden />
          )}
          {delivery ? 'Delivery' : 'Retiro'} · {order.itemCount}{' '}
          {order.itemCount === 1 ? 'producto' : 'productos'} · {formatARS(order.total)}
        </span>
        {order.status === 'ready_for_pickup' && (
          <span className="text-xs font-semibold text-brand-700">Listo para retirar</span>
        )}
      </button>
      <div className="flex gap-2">
        {forward && (
          <Button
            size="sm"
            className="h-9 flex-1 rounded-full"
            disabled={busy}
            onClick={() => onMove(forward)}
          >
            {busy && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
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
              <li key={i} className="flex justify-between gap-3">
                <span>
                  {STATUS_LABEL[h.status]}
                  {h.note && <span className="text-ink-muted"> · {h.note}</span>}
                </span>
                <time className="text-ink-muted tabular-nums">{formatTime(h.changedAt)}</time>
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
