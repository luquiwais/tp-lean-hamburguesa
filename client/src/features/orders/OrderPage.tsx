import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Banknote, Bike, Check, CreditCard, MapPin, Store, X } from 'lucide-react';
import { cn } from 'cn';
import type { CardBrand, OrderDetail, OrderStatus } from '@burger/shared';
import { AppHeader } from '@/app/AppHeader';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { formatARS, formatDateTime } from '@/lib/format';
import { useMenu } from '@/features/menu/queries';
import { BRAND_LABEL } from '@/features/checkout/cardFormat';
import { CancelOrderDialog } from './CancelOrderDialog';
import { OrderTimeline } from './OrderTimeline';
import { useOrder } from './queries';
import { FINAL_STATUSES, STATUS_LABEL } from './status';

// Ruta /pedidos/:id: confirmación + seguimiento en vivo (polling cada 10 s
// mientras el pedido siga activo) + detalle.
export function OrderPage() {
  const { id = '' } = useParams();
  const { state } = useLocation();
  const justPlaced = (state as { justPlaced?: boolean } | null)?.justPlaced === true;
  const { data: order, error, refetch } = useOrder(id);

  // Al llegar desde el checkout la página arrancaría scrolleada abajo.
  // Con llaves: en Chrome nuevo scrollTo() devuelve una Promise, y React
  // tomaría lo que devuelve el efecto como función de limpieza.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  let content: ReactNode;
  if (order) {
    content = <OrderView order={order} justPlaced={justPlaced} />;
  } else if (error instanceof ApiError && error.status < 500) {
    // 404 (no existe o no es tuyo) o 400 (id inválido): mismo mensaje.
    content = (
      <Message title="No encontramos ese pedido" text="Puede que el link esté mal.">
        <Button asChild className="rounded-full">
          <Link to="/pedidos">Ver mis pedidos</Link>
        </Button>
      </Message>
    );
  } else if (error) {
    content = (
      <Message title="No pudimos cargar el pedido" text="Revisá tu conexión y probá de nuevo.">
        <Button className="rounded-full" onClick={() => void refetch()}>
          Reintentar
        </Button>
      </Message>
    );
  } else {
    content = (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando el pedido">
        <div className="h-40 animate-pulse rounded-card bg-white" />
        <div className="h-80 animate-pulse rounded-card bg-white" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bone pb-16">
      <AppHeader back={{ to: '/pedidos', label: 'Mis pedidos' }} />
      <main className="mx-auto max-w-2xl px-4 pt-8 sm:px-6">{content}</main>
    </div>
  );
}

const TITLE: Record<OrderStatus, (delivery: boolean) => string> = {
  pending: () => 'Recibimos tu pedido',
  confirmed: () => 'El local confirmó tu pedido',
  preparing: () => 'Estamos preparando tu pedido',
  on_the_way: () => 'Tu pedido está en camino',
  ready_for_pickup: () => '¡Tu pedido está listo para retirar!',
  delivered: (delivery) => (delivery ? '¡Pedido entregado!' : '¡Pedido retirado!'),
  cancelled: () => 'Pedido cancelado',
  rejected: () => 'El local no pudo tomar tu pedido',
};

function OrderView({ order, justPlaced }: { order: OrderDetail; justPlaced: boolean }) {
  const store = useMenu().data?.store;
  const firstName = order.customerName.trim().split(/\s+/)[0];
  const active = !FINAL_STATUSES.includes(order.status);
  const stopped = order.status === 'cancelled' || order.status === 'rejected';
  const delivery = order.fulfillment === 'delivery';
  const title =
    justPlaced && order.status === 'pending'
      ? `¡Listo, ${firstName}! Recibimos tu pedido`
      : TITLE[order.status](delivery);

  return (
    <div className="flex flex-col gap-4">
      {/* Avisa a lectores de pantalla cuando el estado cambia solo (polling). */}
      <p className="sr-only" aria-live="polite">
        Estado del pedido: {STATUS_LABEL[order.status]}
      </p>

      <section
        className={cn(
          'relative overflow-hidden rounded-card p-6 text-white shadow-sm transition-colors duration-700 sm:p-8',
          stopped ? 'bg-ink' : 'bg-brand-600',
        )}
      >
        <span aria-hidden className="absolute -top-16 -right-16 size-56 rounded-full bg-white/10" />
        <span
          aria-hidden
          className="absolute -bottom-24 -left-10 size-64 rounded-full bg-white/5"
        />
        {(justPlaced || order.status === 'delivered' || stopped) && (
          <span
            className={cn(
              'relative mb-4 grid size-14 place-items-center rounded-full bg-white shadow-lg motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500',
              stopped ? 'text-ink' : 'text-brand-600',
            )}
          >
            {stopped ? (
              <X className="size-7" strokeWidth={3} aria-hidden />
            ) : (
              <Check className="size-7" strokeWidth={3} aria-hidden />
            )}
          </span>
        )}
        <p className="relative text-sm font-semibold tracking-widest text-white/80 uppercase">
          Pedido #{order.orderNumber} · {formatDateTime(order.createdAt)}
        </p>
        <h1 className="relative mt-1 text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
        {active && store && (
          <p className="relative mt-3 text-white/85">
            {delivery
              ? `Llega en ${store.etaMin}–${store.etaMax} min aproximadamente.`
              : `Va a estar listo en ${store.etaMin}–${store.etaMax} min aproximadamente.`}
          </p>
        )}
      </section>

      <section
        aria-labelledby="tracking-title"
        className="rounded-card bg-white p-5 shadow-sm ring-1 ring-line sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="tracking-title" className="text-xl font-bold">
            Seguimiento
          </h2>
          {active && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <span className="relative flex size-2">
                <span className="absolute inset-0 rounded-full bg-brand-500 motion-safe:animate-ping" />
                <span className="relative size-2 rounded-full bg-brand-600" />
              </span>
              En vivo
            </span>
          )}
        </div>
        <OrderTimeline order={order} />
        {order.canCancel && (
          <div className="mt-6 flex flex-col gap-1 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-muted">
              Podés cancelarlo hasta que empiecen a prepararlo.
            </p>
            <CancelOrderDialog orderId={order.id} orderNumber={order.orderNumber} />
          </div>
        )}
      </section>

      <OrderDetailCard order={order} />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="h-12 flex-1 rounded-full text-base">
          <Link to="/">{stopped || !active ? 'Hacer otro pedido' : 'Volver al menú'}</Link>
        </Button>
        <Button asChild variant="outline" className="h-12 flex-1 rounded-full bg-white text-base">
          <Link to="/pedidos">Mis pedidos</Link>
        </Button>
      </div>
    </div>
  );
}

function OrderDetailCard({ order }: { order: OrderDetail }) {
  const delivery = order.fulfillment === 'delivery';
  const brand = BRAND_LABEL[(order.paymentBrand ?? 'other') as CardBrand] ?? 'Tarjeta';

  return (
    <section
      aria-labelledby="detail-title"
      className="flex flex-col gap-5 rounded-card bg-white p-5 shadow-sm ring-1 ring-line sm:p-6"
    >
      <h2 id="detail-title" className="text-xl font-bold">
        Detalle
      </h2>
      <ul className="flex flex-col gap-3">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-3 text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-bone text-xs font-bold tabular-nums">
              {item.quantity}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{item.productName}</span>
              {item.modifiers.length > 0 && (
                <span className="block text-ink-muted">
                  {item.modifiers
                    .map((m) =>
                      m.quantity > 1 ? `${m.modifierName} ×${m.quantity}` : m.modifierName,
                    )
                    .join(' · ')}
                </span>
              )}
              {item.notes && <span className="block text-ink-muted italic">“{item.notes}”</span>}
            </span>
            <span className="font-semibold tabular-nums">{formatARS(item.itemTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
        <Row label="Subtotal" value={formatARS(order.subtotal)} />
        {delivery && (
          <Row
            label="Envío"
            value={order.deliveryFee === 0 ? 'Gratis' : formatARS(order.deliveryFee)}
          />
        )}
        {order.discount > 0 && (
          <Row label={`Cupón ${order.couponCode ?? ''}`} value={`− ${formatARS(order.discount)}`} />
        )}
        <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="font-display text-xl font-bold tabular-nums">{formatARS(order.total)}</dd>
        </div>
      </dl>

      <div className="grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
        <Info Icon={delivery ? Bike : Store} title={delivery ? 'Delivery' : 'Retiro en el local'}>
          {delivery && order.address ? (
            <span className="flex items-start gap-1">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                {order.address.street} {order.address.number}
                {order.address.apt && `, ${order.address.apt}`}
                {order.address.betweenStreets && ` (entre ${order.address.betweenStreets})`}
              </span>
            </span>
          ) : (
            'Te esperamos en el mostrador.'
          )}
        </Info>
        <Info Icon={order.paymentMethod === 'card' ? CreditCard : Banknote} title="Pago">
          {order.paymentMethod === 'card'
            ? `${brand} terminada en ${order.paymentLast4}`
            : order.cashAmount
              ? `Efectivo: pagás con ${formatARS(order.cashAmount)} (vuelto ${formatARS(order.cashAmount - order.total)})`
              : 'Efectivo al recibir'}
        </Info>
      </div>
      {order.notes && (
        <p className="rounded-xl bg-bone px-4 py-3 text-sm">
          <span className="font-semibold">Aclaraciones:</span> {order.notes}
        </p>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Info({
  Icon,
  title,
  children,
}: {
  Icon: typeof Bike;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bone">
        <Icon className="size-4" aria-hidden />
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <div className="text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

function Message({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-ink-muted">{text}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}
