import { Link } from 'react-router';
import { Bike, ChevronRight, Receipt, Store } from 'lucide-react';
import { cn } from 'cn';
import type { OrderStatus, OrderSummary } from '@burger/shared';
import { AppHeader } from '@/app/AppHeader';
import { Button } from '@/components/ui/button';
import { formatARS, formatDateTime } from '@/lib/format';
import { useMyOrders } from './queries';
import { FINAL_STATUSES, STATUS_LABEL } from './status';

// Ruta /pedidos (protegida): en curso arriba, después el historial.
export function MyOrdersPage() {
  const { data: orders, isPending, isError, refetch } = useMyOrders();
  const active = orders?.filter((o) => !FINAL_STATUSES.includes(o.status)) ?? [];
  const past = orders?.filter((o) => FINAL_STATUSES.includes(o.status)) ?? [];

  return (
    <div className="min-h-dvh bg-bone pb-16">
      <AppHeader back={{ to: '/', label: 'Volver al menú' }} />
      <main className="mx-auto max-w-2xl px-4 pt-8 sm:px-6">
        <h1 className="mb-6 text-3xl font-bold sm:text-4xl">Mis pedidos</h1>

        {isPending ? (
          <div className="flex flex-col gap-3" aria-busy="true" aria-label="Cargando tus pedidos">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-card bg-white" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-lg font-semibold">No pudimos cargar tus pedidos.</p>
            <Button className="rounded-full" onClick={() => void refetch()}>
              Reintentar
            </Button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-card bg-white px-6 py-16 text-center ring-1 ring-line">
            <span className="grid size-16 place-items-center rounded-full bg-bone">
              <Receipt className="size-7 text-ink-muted" aria-hidden />
            </span>
            <p className="text-lg font-semibold">Todavía no hiciste ningún pedido</p>
            <p className="text-ink-muted">Cuando pidas algo, lo vas a poder seguir desde acá.</p>
            <Button asChild className="rounded-full">
              <Link to="/">Ver el menú</Link>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {active.length > 0 && <OrderList title="En curso" orders={active} highlight />}
            {past.length > 0 && <OrderList title="Anteriores" orders={past} />}
          </div>
        )}
      </main>
    </div>
  );
}

function OrderList({
  title,
  orders,
  highlight = false,
}: {
  title: string;
  orders: OrderSummary[];
  highlight?: boolean;
}) {
  const id = `orders-${title}`;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-sm font-semibold tracking-widest text-ink-muted uppercase">
        {title}
      </h2>
      <ul className="flex flex-col gap-3">
        {orders.map((o) => (
          <li key={o.id}>
            <OrderRow order={o} highlight={highlight} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const STATUS_TONE: Record<OrderStatus, string> = {
  pending: 'bg-brand-50 text-brand-700',
  confirmed: 'bg-brand-50 text-brand-700',
  preparing: 'bg-brand-50 text-brand-700',
  on_the_way: 'bg-brand-600 text-white',
  ready_for_pickup: 'bg-brand-600 text-white',
  delivered: 'bg-bone text-ink',
  cancelled: 'bg-accent-600/10 text-accent-700',
  rejected: 'bg-accent-600/10 text-accent-700',
};

function OrderRow({ order, highlight }: { order: OrderSummary; highlight: boolean }) {
  const delivery = order.fulfillment === 'delivery';
  const Icon = delivery ? Bike : Store;
  return (
    <Link
      to={`/pedidos/${order.id}`}
      className={cn(
        'group flex items-center gap-4 rounded-card bg-white p-4 shadow-sm ring-1 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600 sm:p-5',
        highlight ? 'ring-2 ring-brand-600' : 'ring-line',
      )}
    >
      <span
        className={cn(
          'grid size-12 shrink-0 place-items-center rounded-full',
          highlight ? 'bg-brand-600 text-white' : 'bg-bone text-ink',
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold">Pedido #{order.orderNumber}</span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-semibold',
              STATUS_TONE[order.status],
            )}
          >
            {STATUS_LABEL[order.status]}
          </span>
        </p>
        <p className="text-sm text-ink-muted">
          {formatDateTime(order.createdAt)} · {order.itemCount}{' '}
          {order.itemCount === 1 ? 'producto' : 'productos'} · {delivery ? 'Delivery' : 'Retiro'}
        </p>
      </div>
      <span className="font-semibold tabular-nums">{formatARS(order.total)}</span>
      <ChevronRight
        className="size-5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
