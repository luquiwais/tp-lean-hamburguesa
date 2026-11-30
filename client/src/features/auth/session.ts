import { create } from 'zustand';
import { authResponseSchema, type AuthResponse, type AuthUser } from '@burger/shared';

// El access token vive SOLO en memoria (esta variable). No va a localStorage
// ni a sessionStorage: cualquier script inyectado (XSS) podría leerlos.
// Al recargar se pierde y se recupera con POST /auth/refresh, que usa el
// refresh token de la cookie httpOnly (JS no la puede leer).
let accessToken: string | null = null;

type SessionState = {
  // loading: todavía no se probó el refresh del arranque.
  status: 'loading' | 'authenticated' | 'guest';
  user: AuthUser | null;
};

// Sin persist a propósito: el usuario sale del refresh, no del storage.
export const useSession = create<SessionState>(() => ({ status: 'loading', user: null }));

export const getAccessToken = () => accessToken;

export function startSession({ accessToken: token, user }: AuthResponse) {
  accessToken = token;
  useSession.setState({ status: 'authenticated', user });
}

export function endSession() {
  accessToken = null;
  useSession.setState({ status: 'guest', user: null });
}

let inFlight: Promise<boolean> | null = null;

// Un solo refresh a la vez. El back rota el refresh token en cada uso y, si
// le llega uno ya usado, revoca toda la sesión (posible robo): dos refresh en
// paralelo con la misma cookie cerrarían la sesión. Por eso:
// - en la pestaña, todos los que piden refresh comparten la misma Promise;
// - entre pestañas, Web Locks los pone en fila y el segundo manda la cookie
//   ya rotada por el primero.
export function refreshSession(): Promise<boolean> {
  inFlight ??= withLock(doRefresh).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

function withLock(fn: () => Promise<boolean>): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('locks' in navigator)) return fn();
  return navigator.locks.request('burger-auth-refresh', fn) as Promise<boolean>;
}

async function doRefresh(): Promise<boolean> {
  let res: Response;
  try {
    res = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
  } catch {
    // Sin red: al arrancar queda como invitado; si ya tenía sesión no se la
    // cierra por un corte momentáneo.
    if (useSession.getState().status === 'loading') endSession();
    return false;
  }
  if (!res.ok) {
    endSession();
    return false;
  }
  const parsed = authResponseSchema.safeParse(await res.json().catch(() => null));
  if (!parsed.success) {
    endSession();
    return false;
  }
  startSession(parsed.data);
  return true;
}
