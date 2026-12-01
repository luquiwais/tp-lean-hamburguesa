import { Suspense } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import {
  ClipboardList,
  ExternalLink,
  Hamburger,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Settings,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { cn } from 'cn';
import { Switch } from '@/components/Switch';
import { UserMenu } from '@/features/auth/UserMenu';
import { useSettings, useUpdateSettings } from './api';

const NAV: { to: string; label: string; Icon: LucideIcon; end?: boolean }[] = [
  { to: '/admin', label: 'Resumen', Icon: LayoutDashboard, end: true },
  { to: '/admin/pedidos', label: 'Pedidos', Icon: ClipboardList },
  { to: '/admin/productos', label: 'Productos', Icon: UtensilsCrossed },
  { to: '/admin/opciones', label: 'Opciones', Icon: ListChecks },
  { to: '/admin/local', label: 'Local', Icon: Settings },
];

// Panel admin (/admin/*). Se carga aparte (lazy): el cliente no lo descarga.
export function AdminLayout() {
  return (
    <div className="min-h-dvh bg-bone lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 bg-ink p-4 text-white lg:flex">
        <Link
          to="/admin"
          className="flex items-center gap-2 px-2 pt-2 font-display text-lg font-bold"
        >
          <span className="grid size-8 place-items-center rounded-full bg-brand-500">
            <Hamburger className="size-4" aria-hidden />
          </span>
          Panel
        </Link>
        <nav aria-label="Secciones del panel" className="flex flex-col gap-1">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-white',
                  isActive
                    ? 'bg-white text-ink'
                    : 'text-white/75 hover:bg-white/10 hover:text-white',
                )
              }
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <Link
          to="/"
          className="mt-auto flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <ExternalLink className="size-4" aria-hidden />
          Ver la tienda
        </Link>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Link to="/admin" className="flex items-center gap-2 font-display font-bold lg:hidden">
              <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-white">
                <Hamburger className="size-4" aria-hidden />
              </span>
              Panel
            </Link>
            <StoreToggle />
            {/* En mobile no hay barra lateral: "Ver la tienda" va acá. */}
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-bone lg:hidden"
            >
              <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only">Ver la tienda</span>
            </Link>
            <UserMenu />
          </div>
          {/* Mobile: secciones como pestañas. */}
          <nav
            aria-label="Secciones del panel"
            className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden"
          >
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'h-8 shrink-0 rounded-full px-3 text-sm leading-8 font-semibold',
                    isActive ? 'bg-ink text-white' : 'bg-bone text-ink',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<PageSpinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

// "Local abierto" siempre a mano: cerrar el local frena los pedidos nuevos.
function StoreToggle() {
  const { data } = useSettings();
  const update = useUpdateSettings();
  if (!data) return <div className="h-8 w-40 animate-pulse rounded-full bg-bone" aria-hidden />;
  return (
    <label className="ml-auto flex cursor-pointer items-center gap-2 rounded-full bg-bone py-1 pr-1 pl-3 text-sm font-semibold lg:ml-0">
      <span className={cn('size-2 rounded-full', data.isOpen ? 'bg-brand-500' : 'bg-accent-600')} />
      {data.isOpen ? 'Local abierto' : 'Local cerrado'}
      <Switch
        checked={data.isOpen}
        onCheckedChange={(isOpen) => update.mutate({ isOpen })}
        label="Local abierto"
      />
    </label>
  );
}

export function PageSpinner() {
  return (
    <div className="grid min-h-60 place-items-center" aria-busy="true">
      <Loader2 className="size-7 animate-spin text-brand-600" aria-hidden />
      <span className="sr-only">Cargando</span>
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-3xl font-bold">{title}</h1>
      {children}
    </div>
  );
}
