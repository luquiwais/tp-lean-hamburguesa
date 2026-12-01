import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { cn } from 'cn';
import type { Dashboard } from '@burger/shared';
import { Button } from '@/components/ui/button';
import { formatARS } from '@/lib/format';
import { STATUS_LABEL } from '@/features/orders/status';
import { useDashboard } from './api';
import { PageSpinner, PageTitle } from './AdminLayout';
import { StoreClosedBanner } from './StoreClosedBanner';

// Colores de los gráficos (validados con el script de dataviz): una sola
// serie en verde; delivery vs retiro, verde + violeta (pasa daltonismo) y
// siempre con etiqueta directa, nunca solo color.
const SERIES = '#3d8a4b';
const SPLIT = { delivery: '#3d8a4b', pickup: '#7a5bc2' };

export function DashboardPage() {
  const { data, isPending, isError, refetch } = useDashboard();
  return (
    <>
      <StoreClosedBanner />
      <PageTitle title="Resumen">
        <Button asChild className="rounded-full">
          <Link to="/admin/pedidos">
            Ver pedidos
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </PageTitle>
      {isPending ? (
        <PageSpinner />
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 py-16">
          <p className="font-semibold">No pudimos cargar el resumen.</p>
          <Button className="rounded-full" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <DashboardView data={data} />
      )}
    </>
  );
}

function DashboardView({ data }: { data: Dashboard }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Ventas de hoy"
          value={formatARS(data.today.revenue)}
          sub={`${data.today.orders} ${data.today.orders === 1 ? 'pedido' : 'pedidos'}`}
        />
        <Stat
          label="Pedidos activos"
          value={String(data.activeOrders)}
          sub={
            <Link to="/admin/pedidos" className="font-semibold text-brand-700 hover:underline">
              Ir a la cocina
            </Link>
          }
          highlight={data.activeOrders > 0}
        />
        <Stat
          label="Últimos 7 días"
          value={formatARS(data.last7Days.revenue)}
          sub={`Ticket promedio ${formatARS(data.last7Days.averageTicket)}`}
        />
        <Stat
          label="Últimos 30 días"
          value={formatARS(data.last30Days.revenue)}
          sub={`${data.last30Days.orders} pedidos`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Ventas por día" subtitle="Últimos 7 días, sin cancelados ni rechazados">
          <SalesChart days={data.salesByDay} />
        </Card>
        <Card title="Más vendidos" subtitle="Unidades, últimos 30 días">
          <TopProducts items={data.topProducts} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Delivery o retiro" subtitle="Pedidos de los últimos 30 días">
          <FulfillmentSplit {...data.byFulfillment} />
        </Card>
        <Card title="Pedidos por estado" subtitle="Últimos 30 días">
          <ul className="flex flex-wrap gap-2">
            {Object.entries(data.byStatus).map(([status, count]) => (
              <li
                key={status}
                className="inline-flex items-center gap-2 rounded-full bg-bone px-3 py-1.5 text-sm"
              >
                {STATUS_LABEL[status as keyof typeof STATUS_LABEL] ?? status}
                <strong className="tabular-nums">{count}</strong>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value: string;
  sub: ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-card p-4 shadow-sm ring-1 sm:p-5',
        highlight ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white ring-line',
      )}
    >
      <p className={cn('text-sm font-medium', highlight ? 'text-white/80' : 'text-ink-muted')}>
        {label}
      </p>
      <p className="font-display text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      <div
        className={cn('text-sm', highlight ? 'text-white/85 [&_a]:text-white' : 'text-ink-muted')}
      >
        {sub}
      </div>
    </div>
  );
}

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-card bg-white p-5 shadow-sm ring-1 ring-line">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mb-4 text-sm text-ink-muted">{subtitle}</p>
      {children}
    </section>
  );
}

// "2026-11-30" -> "lun 30" (el back agrupa los días en hora de Argentina).
const dayLabel = new Intl.DateTimeFormat('es-AR', {
  weekday: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const formatDay = (date: string) => dayLabel.format(new Date(`${date}T12:00:00Z`)).replace(',', '');

// Barras verticales de una serie: punta redondeada de 4px, 2px de aire entre
// barras, grilla tenue, tooltip por barra y tabla para lectores de pantalla.
function SalesChart({ days }: { days: Dashboard['salesByDay'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const shown = hover !== null ? days[hover] : undefined;

  return (
    <div>
      <p className="mb-3 h-5 text-sm" aria-hidden>
        {shown ? (
          <>
            <strong>{formatDay(shown.date)}:</strong> {formatARS(shown.revenue)} · {shown.orders}{' '}
            {shown.orders === 1 ? 'pedido' : 'pedidos'}
          </>
        ) : (
          <span className="text-ink-muted">Pasá el mouse por una barra para ver el detalle</span>
        )}
      </p>
      <div className="relative h-48" aria-hidden>
        {/* Grilla: máximo y mitad */}
        {[1, 0.5].map((f) => (
          <div
            key={f}
            className="absolute inset-x-0 border-t border-dashed border-line"
            style={{ bottom: `${f * 100}%` }}
          >
            <span className="absolute -top-2.5 right-0 bg-white pl-1 text-[11px] text-ink-muted tabular-nums">
              {formatARS(Math.round(max * f))}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end gap-[2px] border-b border-line pr-16">
          {days.map((d, i) => (
            <div
              key={d.date}
              className="flex h-full flex-1 cursor-default items-end px-1 sm:px-2"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <div
                className="w-full rounded-t-[4px] transition-[height,opacity] duration-500"
                style={{
                  height: `${(d.revenue / max) * 100}%`,
                  minHeight: d.revenue > 0 ? 2 : 0,
                  background: SERIES,
                  opacity: hover === null || hover === i ? 1 : 0.45,
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-[2px] pr-16 text-center text-xs text-ink-muted" aria-hidden>
        {days.map((d) => (
          <span key={d.date} className="flex-1 capitalize">
            {formatDay(d.date)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Ventas por día, últimos 7 días</caption>
        <thead>
          <tr>
            <th>Día</th>
            <th>Ventas</th>
            <th>Pedidos</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>{formatDay(d.date)}</td>
              <td>{formatARS(d.revenue)}</td>
              <td>{d.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TopProducts({ items }: { items: Dashboard['topProducts'] }) {
  if (items.length === 0) return <p className="text-sm text-ink-muted">Todavía no hay ventas.</p>;
  const max = Math.max(...items.map((i) => i.quantity));
  return (
    <ol className="flex flex-col gap-3">
      {items.map((p, i) => (
        <li key={p.productName} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">
              <span className="mr-2 text-ink-muted tabular-nums">{i + 1}.</span>
              {p.productName}
            </span>
            <span className="shrink-0 tabular-nums">
              <strong>{p.quantity}</strong>{' '}
              <span className="text-ink-muted">· {formatARS(p.revenue)}</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-bone" aria-hidden>
            <div
              className="h-full rounded-full transition-[width] duration-700"
              style={{ width: `${(p.quantity / max) * 100}%`, background: SERIES }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

function FulfillmentSplit({ delivery, pickup }: { delivery: number; pickup: number }) {
  const total = delivery + pickup;
  if (total === 0) return <p className="text-sm text-ink-muted">Todavía no hay pedidos.</p>;
  const parts = [
    { key: 'delivery', label: 'Delivery', value: delivery, color: SPLIT.delivery },
    { key: 'pickup', label: 'Retiro', value: pickup, color: SPLIT.pickup },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-4 gap-[2px] overflow-hidden rounded-full" aria-hidden>
        {parts.map(
          (p) =>
            p.value > 0 && (
              <div
                key={p.key}
                style={{ width: `${(p.value / total) * 100}%`, background: p.color }}
              />
            ),
        )}
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-2">
            <span className="size-3 rounded-sm" style={{ background: p.color }} aria-hidden />
            {p.label}
            <strong className="tabular-nums">
              {p.value} ({Math.round((p.value / total) * 100)}%)
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
