import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { Loader2 } from 'lucide-react';
import type { Role } from '@burger/shared';
import { useSession } from './session';

// Guarda de rutas del front (checkout, mis pedidos, admin). Es solo UX: la
// seguridad real está en el back, que valida el JWT y el rol en cada request.
export function RequireAuth({ children, role }: { children: ReactNode; role?: Role }) {
  const { status, user } = useSession();
  const { pathname, search } = useLocation();

  if (status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden />
        <span className="sr-only">Cargando tu sesión</span>
      </div>
    );
  }
  if (!user) {
    return <Navigate to={`/ingresar?volver=${encodeURIComponent(pathname + search)}`} replace />;
  }
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}
