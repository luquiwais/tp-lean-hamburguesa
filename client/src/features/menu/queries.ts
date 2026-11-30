import { useQuery, type QueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const menuQuery = { queryKey: ['menu'], queryFn: api.menu } as const;

export const productQuery = (slug: string) =>
  ({ queryKey: ['product', slug], queryFn: () => api.product(slug) }) as const;

export const useMenu = () => useQuery(menuQuery);

export const useProduct = (slug: string) => useQuery(productQuery(slug));

// Al pasar el mouse (o el foco) por una card se precarga el detalle: cuando
// el usuario hace click, el personalizador abre sin esperar al server.
export const prefetchProduct = (client: QueryClient, slug: string) =>
  void client.prefetchQuery(productQuery(slug));
