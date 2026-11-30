import { menuResponseSchema, productDetailSchema } from '@burger/shared';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Parser<T> = { parse: (data: unknown) => T };

// Los reintentos (3, con backoff y sin reintentar 4xx) y el dedup de GETs los
// hace TanStack Query (ver main.tsx); acá solo se hace el fetch y se valida
// la respuesta contra el schema compartido.
async function get<T>(path: string, schema: Parser<T>): Promise<T> {
  const res = await fetch(`/api${path}`, { headers: { Accept: 'application/json' } });
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const error = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      res.status,
      error?.code ?? 'HTTP_ERROR',
      error?.message ?? `Error ${res.status}`,
    );
  }
  return schema.parse(body);
}

// Contrato en docs/api.md.
export const api = {
  menu: () => get('/menu', menuResponseSchema),
  product: (slug: string) => get(`/products/${encodeURIComponent(slug)}`, productDetailSchema),
};
