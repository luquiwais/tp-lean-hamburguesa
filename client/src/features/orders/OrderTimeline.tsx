import {
  Bike,
  Check,
  ChefHat,
  ClipboardCheck,
  PackageCheck,
  Receipt,
  Store,
  X,
} from 'lucide-react';
import { cn } from 'cn';
import type { OrderDetail, OrderStatus } from '@burger/shared';
import { formatTime } from '@/lib/format';
import { STATUS_LABEL } from './status';

type Step = { status: OrderStatus; label: string; Icon: typeof Check; hint: string };

// Camino feliz según la modalidad (igual que nextStatusesFor del back: un
// delivery nunca pasa por "listo para retirar" y un retiro nunca sale "en camino").
function stepsFor(fulfillment: OrderDetail['fulfillment']): Step[] {
  const delivery = fulfillment === 'delivery';
  return [
    { status: 'pending', label: 'Recibido', Icon: Receipt, hint: 'El local ya tiene tu pedido.' },
    {
      status: 'confirmed',
      label: 'Confirmado',
      Icon: ClipboardCheck,
      hint: 'Lo aceptaron y entra a la cocina.',
    },
    {
      status: 'preparing',
      label: 'En preparación',
      Icon: ChefHat,
      hint: 'Tu pedido se está haciendo al momento.',
    },
    delivery
      ? {
          status: 'on_the_way',
          label: 'En camino',
          Icon: Bike,
          hint: 'El repartidor va para allá.',
        }
      : {
          status: 'ready_for_pickup',
          label: 'Listo para retirar',
          Icon: Store,
          hint: 'Pasá por el mostrador cuando quieras.',
        },
    {
      status: 'delivered',
      label: delivery ? 'Entregado' : 'Retirado',
      Icon: PackageCheck,
      hint: '¡Que lo disfrutes!',
    },
  ];
}

export function OrderTimeline({ order }: { order: OrderDetail }) {
  const steps = stepsFor(order.fulfillment);
  const when = new Map(order.history.map((h) => [h.status, h.changedAt]));
  const stopped = order.status === 'cancelled' || order.status === 'rejected';
  // Hasta dónde llegó (si se canceló, el último paso del camino que alcanzó).
  const reached = steps.reduce((last, s, i) => (when.has(s.status) ? i : last), 0);
  const current = stopped ? -1 : steps.findIndex((s) => s.status === order.status);
  const stopEntry = stopped ? order.history.find((h) => h.status === order.status) : undefined;

  return (
    <ol className="flex flex-col" aria-label="Estado del pedido">
      {steps.map((step, i) => {
        const done = stopped ? i <= reached : i < current || order.status === 'delivered';
        const active = i === current && order.status !== 'delivered';
        const last = i === steps.length - 1;
        // Si se canceló, los pasos que no llegaron se cortan.
        if (stopped && i > reached) return null;
        return (
          <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && !(stopped && i === reached) && (
              <span
                aria-hidden
                className={cn(
                  'absolute top-10 bottom-0 left-5 w-0.5 -translate-x-1/2 transition-colors duration-700',
                  done ? 'bg-brand-600' : 'bg-line',
                )}
              />
            )}
            <span
              className={cn(
                'relative grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-500',
                done && 'bg-brand-600 text-white',
                active && 'bg-brand-600 text-white',
                !done && !active && 'bg-bone text-ink-muted',
              )}
            >
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-brand-600/40 motion-safe:animate-ping"
                />
              )}
              {done && !active ? (
                <Check className="relative size-5" strokeWidth={3} aria-hidden />
              ) : (
                <step.Icon className="relative size-5" aria-hidden />
              )}
            </span>
            <div className="flex min-w-0 flex-1 flex-col pt-2">
              <p className="flex items-baseline justify-between gap-3">
                <span
                  className={cn('font-semibold', !done && !active && 'text-ink-muted')}
                  aria-current={active ? 'step' : undefined}
                >
                  {step.label}
                </span>
                {when.has(step.status) && (
                  <time
                    dateTime={when.get(step.status)}
                    className="text-sm text-ink-muted tabular-nums"
                  >
                    {formatTime(when.get(step.status)!)}
                  </time>
                )}
              </p>
              {active && <p className="text-sm text-ink-muted">{step.hint}</p>}
            </div>
          </li>
        );
      })}

      {stopped && (
        <li className="relative flex gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-600 text-white">
            <X className="size-5" strokeWidth={3} aria-hidden />
          </span>
          <div className="flex min-w-0 flex-1 flex-col pt-2">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-semibold text-accent-700">{STATUS_LABEL[order.status]}</span>
              {stopEntry && (
                <time dateTime={stopEntry.changedAt} className="text-sm text-ink-muted">
                  {formatTime(stopEntry.changedAt)}
                </time>
              )}
            </p>
            {stopEntry?.note && <p className="text-sm text-ink-muted">{stopEntry.note}</p>}
          </div>
        </li>
      )}
    </ol>
  );
}
