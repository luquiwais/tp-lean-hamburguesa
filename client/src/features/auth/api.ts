import { authResponseSchema, type LoginInput, type RegisterInput } from '@burger/shared';
import { request } from '@/lib/api';
import { clearPrivateQueries } from '@/lib/queryClient';
import { endSession, startSession } from './session';

export async function login(input: LoginInput) {
  startSession(await request('/auth/login', authResponseSchema, { method: 'POST', body: input }));
}

export async function register(input: RegisterInput) {
  startSession(
    await request('/auth/register', authResponseSchema, { method: 'POST', body: input }),
  );
}

export async function logout() {
  try {
    // Revoca el refresh token en el back y borra la cookie.
    await request('/auth/logout', null, { method: 'POST' });
  } catch {
    // Aunque falle la red, la sesión local se cierra igual.
  }
  endSession();
  clearPrivateQueries();
}

// ?volver= solo acepta rutas internas: evita usarlo como redirección abierta
// (ej. ?volver=//sitio-malicioso.com).
export function safeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return null;
  }
  return value;
}
