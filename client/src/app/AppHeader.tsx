import { Link } from 'react-router';
import { ArrowLeft, Hamburger } from 'lucide-react';
import { UserMenu } from '@/features/auth/UserMenu';

type Props = {
  /** Link "volver" a la izquierda en vez del logo completo (checkout, pedido). */
  back?: { to: string; label: string };
};

export function AppHeader({ back }: Props) {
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
        <UserMenu />
      </div>
    </header>
  );
}
