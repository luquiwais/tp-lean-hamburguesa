import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '@/lib/api';
import { ApiError } from '@/lib/apiError';
import { safeReturnPath } from './api';
import { endSession, getAccessToken, refreshSession, startSession, useSession } from './session';

const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'ana@mail.com',
  name: 'Ana',
  phone: null,
  role: 'customer' as const,
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const authBody = (token: string) => ({ accessToken: token, expiresIn: 900, user });
const unauthorized = () =>
  json(401, { error: { code: 'UNAUTHORIZED', message: 'Sesion invalida' }, traceId: 't' });

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  endSession();
  useSession.setState({ status: 'loading' });
});

afterEach(() => vi.unstubAllGlobals());

describe('refreshSession', () => {
  it('con cookie valida deja el token en memoria y el usuario logueado', async () => {
    fetchMock.mockResolvedValueOnce(json(200, authBody('tok-1')));

    expect(await refreshSession()).toBe(true);
    expect(getAccessToken()).toBe('tok-1');
    expect(useSession.getState()).toMatchObject({ status: 'authenticated', user });
  });

  it('comparte un solo request entre llamadas simultaneas (el back revoca si se reusa)', async () => {
    fetchMock.mockResolvedValue(json(200, authBody('tok-1')));

    const results = await Promise.all([refreshSession(), refreshSession(), refreshSession()]);

    expect(results).toEqual([true, true, true]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('con 401 queda como invitado', async () => {
    fetchMock.mockResolvedValueOnce(unauthorized());

    expect(await refreshSession()).toBe(false);
    expect(getAccessToken()).toBeNull();
    expect(useSession.getState().status).toBe('guest');
  });

  it('sin red no cierra una sesion activa', async () => {
    startSession(authBody('tok-1'));
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    expect(await refreshSession()).toBe(false);
    expect(useSession.getState().status).toBe('authenticated');
  });
});

describe('request con auth', () => {
  it('manda el token y, ante un 401, refresca y reintenta una vez con el nuevo', async () => {
    startSession(authBody('vencido'));
    fetchMock
      .mockResolvedValueOnce(unauthorized()) // request original
      .mockResolvedValueOnce(json(200, authBody('nuevo'))) // refresh
      .mockResolvedValueOnce(json(200, { ok: true })); // reintento

    const data = await request('/orders/mine', { parse: (d) => d }, { auth: true });

    expect(data).toEqual({ ok: true });
    const headers = (call: number) =>
      (fetchMock.mock.calls[call]?.[1]?.headers ?? {}) as Record<string, string>;
    expect(headers(0).Authorization).toBe('Bearer vencido');
    expect(fetchMock.mock.calls[1]?.[0]).toBe('/api/auth/refresh');
    expect(headers(2).Authorization).toBe('Bearer nuevo');
  });

  it('si el refresh tambien falla, cierra la sesion y tira el 401', async () => {
    startSession(authBody('vencido'));
    fetchMock.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(unauthorized());

    await expect(request('/orders/mine', null, { auth: true })).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(useSession.getState().status).toBe('guest');
  });

  it('un 400 trae los errores por campo', async () => {
    fetchMock.mockResolvedValueOnce(
      json(400, {
        error: { code: 'BAD_REQUEST', message: 'Datos invalidos', details: { email: ['x'] } },
        traceId: 't',
      }),
    );

    const err = await request('/auth/login', null, { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    );

    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).fieldErrors).toEqual({ email: ['x'] });
  });
});

describe('safeReturnPath', () => {
  it('acepta rutas internas', () => {
    expect(safeReturnPath('/checkout')).toBe('/checkout');
    expect(safeReturnPath('/pedidos/abc?x=1')).toBe('/pedidos/abc?x=1');
  });

  it('rechaza redirecciones a otros sitios', () => {
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'evil.com', '', null]) {
      expect(safeReturnPath(bad)).toBeNull();
    }
  });
});
