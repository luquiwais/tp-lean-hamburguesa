import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './apiError';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Plan: 3 reintentos (300/600/1200 ms + jitter) y nunca reintentar un 4xx.
      retry: (failureCount, error) =>
        failureCount < 3 && !(error instanceof ApiError && error.status < 500),
      retryDelay: (attempt) => 300 * 2 ** attempt + Math.random() * 100,
    },
  },
});

// Datos públicos que pueden quedar en caché al cerrar sesión.
const PUBLIC_QUERIES = new Set(['menu', 'product']);

// Al cerrar sesión se borra todo lo privado (pedidos, admin) para que el
// próximo usuario del mismo navegador no lo vea.
export const clearPrivateQueries = () =>
  queryClient.removeQueries({ predicate: (q) => !PUBLIC_QUERIES.has(String(q.queryKey[0])) });
