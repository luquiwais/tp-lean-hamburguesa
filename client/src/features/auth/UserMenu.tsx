import { Link } from 'react-router';
import { DropdownMenu } from 'radix-ui';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Receipt,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { logout } from './api';
import { useSession } from './session';

const itemClass =
  'flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium outline-none select-none data-[highlighted]:bg-bone [&_svg]:size-4 [&_svg]:text-ink-muted';

// Header: "Ingresar" para el invitado o el menú de la cuenta.
export function UserMenu() {
  const { status, user } = useSession();

  // Mientras se prueba el refresh del arranque: placeholder del mismo tamaño
  // (evita que "Ingresar" aparezca y desaparezca).
  if (status === 'loading') {
    return <div className="h-9 w-28 animate-pulse rounded-full bg-bone" aria-hidden />;
  }

  if (!user) {
    return (
      <Link
        to="/ingresar"
        className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold transition-colors hover:bg-bone focus-visible:outline-2 focus-visible:outline-brand-600"
      >
        <UserRound className="size-4" aria-hidden />
        Ingresar
      </Link>
    );
  }

  const firstName = user.name.trim().split(/\s+/)[0] ?? user.name;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="group inline-flex h-9 items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-semibold transition-colors hover:bg-bone focus-visible:outline-2 focus-visible:outline-brand-600 data-[state=open]:bg-bone">
        <span
          aria-hidden
          className="grid size-7 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white uppercase"
        >
          {firstName.charAt(0)}
        </span>
        <span className="max-w-32 truncate">
          <span className="sr-only">Tu cuenta: </span>
          {firstName}
        </span>
        <ChevronDown
          className="size-4 text-ink-muted transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-64 rounded-2xl border border-line bg-white p-1.5 shadow-lg data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DropdownMenu.Label className="px-3 py-2">
            <p className="font-semibold">{user.name}</p>
            <p className="truncate text-sm text-ink-muted">{user.email}</p>
            {user.role === 'admin' && (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                <ShieldCheck className="size-3" aria-hidden />
                Administrador
              </p>
            )}
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          {user.role === 'admin' && (
            <DropdownMenu.Item asChild className={itemClass}>
              <Link to="/admin">
                <LayoutDashboard aria-hidden />
                Panel admin
              </Link>
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item asChild className={itemClass}>
            <Link to="/pedidos">
              <Receipt aria-hidden />
              Mis pedidos
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item className={itemClass} onSelect={() => void logout()}>
            <LogOut aria-hidden />
            Cerrar sesión
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
