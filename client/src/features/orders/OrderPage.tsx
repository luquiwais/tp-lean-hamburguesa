import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Bike, Check, CreditCard, Banknote, MapPin, Store } from 'lucide-react';
import { cn } from 'cn';
import type { OrderDetail } from '@burger/shared';
import { AppHeader } from '@/app/AppHeader';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { formatARS } from '@/lib/format';
import { useMenu } from '@/features/menu/queries';
import { BRAND_LABEL } from '@/features/checkout/cardFormat';
import { useOrder } from './queries';
import { FINAL_STATUSES, STATUS_LABEL } from './status';

// Ruta /pedidos/:id. Por ahora: confirmación y detalle. El seguimiento con
// línea de tiempo y polling se suma en el paso 4 del front.
export function OrderPage() {
  const { id = '' } = useParams();
  const { state } = useLocation();
  const justPlaced = (state as { justPlaced?: boolean } | null)?.justPlaced === true;
  const { data: order, error, refetch } = useOrder(id);

  // Al llegar desde el checkout la página arrancaría scrolleada abajo.
  useEffect(() => window.scrollTo(0, 0), [id]);

  let content: ReactNode;
  if (order) {
    content = <OrderView order={order} justPlaced={justPlaced} />;
  } else if (error instanceof ApiError && error.status < 500) {
    // 404 (no existe o no es tuyo) o 400 (id inválido): mismo mensaje.
    content = (
      <Message title="No encontramos ese pedido" text="Puede que el link esté mal.">
        <Button asChild className="rounded-full">
          <Link to="/">Volver al menú</Link>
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
        <div className="h-72 animate-pulse rounded-card bg-white" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bone pb-16">
      <AppHeader back={{ to: '/', label: 'Volver al menú' }} />
      <main className="mx-auto max-w-2xl px-4 pt-8 sm:px-6">{content}</main>
    </div>
  );
}

function OrderView({ order, justPlaced }: { order: OrderDetail; justPlaced: boolean }) {
  const store = useMenu().data?.store;
  const firstName = order.customerName.trim().split(/\s+/)[0];
  const active = !FINAL_STATUSES.includes(order.status);
  const delivery = order.fulfillment === 'delivery';

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-card bg-brand-600 p-6 text-white shadow-sm sm:p-8">
        <span aria-hidden className="absolute -top-16 -right-16 size-56 rounded-full bg-white/10" />
        <span
          aria-hidden
          className="absolute -bottom-24 -left-10 size-64 rounded-full bg-brand-500/40"
        />
        {justPlaced && (
          <span className="relative mb-4 grid size-14 place-items-center rounded-full bg-white text-brand-600 shadow-lg motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500">
            <Check className="size-7" strokeWidth={3} aria-hidden />
          </span>
        )}
        <p className="relative text-sm font-semibold tracking-widest text-white/80 uppercase">
          Pedido #{order.orderNumber}
        </p>
        <h1 className="relative mt-1 text-3xl font-bold text-balance sm:text-4xl">
          {justPlaced ? `¡Listo, ${firstName}! Recibimos tu pedido` : STATUS_LABEL[order.status]}
        </h1>
        <div className="relative mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-brand-700">
            <span
              className={cn(
                'size-2 rounded-full',
                active ? 'bg-brand-500 motion-safe:animate-pulse' : 'bg-ink-muted',
              )}
              aria-hidden
            />
            {STATUS_LABEL[order.status]}
          </span>
          {active && store && (
            <span className="rounded-full bg-white/15 px-3 py-1 font-medium">
              {delivery
                ? `Llega en ${store.etaMin}–${store.etaMax} min`
                : `Listo para retirar en ${store.etaMin}–${store.etaMax} min`}
            </span>
          )}
        </div>
      </section>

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
            <Row
              label={`Cupón ${order.couponCode ?? ''}`}
              value={`− ${formatARS(order.discount)}`}
            />
          )}
          <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="font-display text-xl font-bold tabular-nums">
              {formatARS(order.total)}
            </dd>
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
              ? `${BRAND_LABEL[(order.paymentBrand ?? 'other') as keyof typeof BRAND_LABEL] ?? 'Tarjeta'} terminada en ${order.paymentLast4}`
              : order.cashAmount
                ? `Efectivo: pagás con ${formatARS(order.cashAmount)} (vuelto ${formatARS(order.cashAmount - order.total)})`
                : 'Efectivo al recibir'}
          </Info>
        </div>
      </section>

      <Button asChild variant="outline" className="h-12 rounded-full bg-white text-base">
        <Link to="/">Volver al menú</Link>
      </Button>
    </div>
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
