import { Link } from 'react-router';
import { ArrowLeft, Hamburger, LayoutDashboard } from 'lucide-react';
import { UserMenu } from '@/features/auth/UserMenu';
import { useSession } from '@/features/auth/session';

type Props = {
  /** Link "volver" a la izquierda en vez del logo completo (checkout, pedido). */
  back?: { to: string; label: string };
};

export function AppHeader({ back }: Props) {
  const isAdmin = useSession((s) => s.user?.role === 'admin');
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {back ? (
          <Link
            to={back.to}
            className="-ml-2 inline-flex h-10 items-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors hover:bg-bone focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {back.label}
          </Link>
        ) : (
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-white">
              <Hamburger className="size-4" aria-hidden />
            </span>
            Hamburguesería
          </Link>
        )}
        <div className="flex items-center gap-2">
          {/* El admin llega al panel en un toque desde cualquier pantalla de la tienda. */}
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex h-9 items-center gap-2 rounded-full bg-ink px-3 text-sm font-semibold text-white transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:px-4"
            >
              <LayoutDashboard className="size-4" aria-hidden />
              <span className="max-sm:sr-only">Panel admin</span>
            </Link>
          )}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
