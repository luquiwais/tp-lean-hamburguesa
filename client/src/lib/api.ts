import { menuResponseSchema, productDetailSchema } from '@burger/shared';
import { endSession, getAccessToken, refreshSession } from '@/features/auth/session';
import { toApiError } from './apiError';

export { ApiError } from './apiError';

type Parser<T> = { parse: (data: unknown) => T };

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Objeto (va como JSON) o FormData (subida de imágenes). */
  body?: unknown;
  /** Manda el access token y, ante un 401, refresca y reintenta una vez. */
  auth?: boolean;
  signal?: AbortSignal;
};

function send(path: string, { method = 'GET', body, auth = false, signal }: Options) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const isForm = body instanceof FormData;
  // Con FormData el navegador pone el Content-Type (con el boundary).
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const token = auth ? getAccessToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetch(`/api${path}`, {
    method,
    headers,
    body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    // La cookie del refresh token solo viaja a /api/auth.
    credentials: path.startsWith('/auth/') ? 'include' : 'same-origin',
    signal,
  });
}

// Fetch + validación de la respuesta contra el schema compartido. Los
// reintentos de red (3, con backoff, sin reintentar 4xx) y el dedup de GETs
// los hace TanStack Query (lib/queryClient.ts).
export async function request<T = void>(
  path: string,
  schema?: Parser<T> | null,
  options: Options = {},
): Promise<T> {
  let res = await send(path, options);

  // Access token vencido (15 min) o todavía sin cargar: un refresh y se
  // reintenta una sola vez. Si el refresh falla, la sesión terminó.
  if (options.auth && res.status === 401 && (await refreshSession())) {
    res = await send(path, options);
  }
  if (!res.ok) {
    if (options.auth && res.status === 401) endSession();
    throw await toApiError(res);
  }
  if (!schema || res.status === 204) return undefined as T;
  return schema.parse(await res.json());
}

// Contrato en docs/api.md.
export const api = {
  menu: () => request('/menu', menuResponseSchema),
  product: (slug: string) => request(`/products/${encodeURIComponent(slug)}`, productDetailSchema),
};
