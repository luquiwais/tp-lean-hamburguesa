import { Link, useLocation } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { useSession } from '@/features/auth/session';
import { useMyOrders } from './queries';
import { FINAL_STATUSES, STATUS_LABEL } from './status';

// En el menú: "Tu pedido #6 está En preparación · Seguilo". Solo con sesión
// y si hay un pedido en curso (el más reciente).
export function ActiveOrderBanner() {
  const loggedIn = useSession((s) => s.status === 'authenticated');
  const { data } = useMyOrders(loggedIn);
  const { pathname } = useLocation();
  const active = data?.find((o) => !FINAL_STATUSES.includes(o.status));
  if (!loggedIn || !active || pathname !== '/') return null;

  return (
    <div className="bg-ink text-white">
      <Link
        to={`/pedidos/${active.id}`}
        className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-6"
      >
        <span className="relative flex size-2.5 shrink-0">
          <span className="absolute inset-0 rounded-full bg-brand-500 motion-safe:animate-ping" />
          <span className="relative size-2.5 rounded-full bg-brand-500" />
        </span>
        <span className="min-w-0 flex-1 truncate">
          Tu pedido <strong>#{active.orderNumber}</strong> está{' '}
          <strong>{STATUS_LABEL[active.status].toLowerCase()}</strong>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
          Seguilo
          <ChevronRight className="size-4" aria-hidden />
        </span>
      </Link>
    </div>
  );
}
