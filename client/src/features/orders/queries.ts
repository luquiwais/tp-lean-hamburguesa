import { useQuery } from '@tanstack/react-query';
import { orderDetailSchema } from '@burger/shared';
import { request } from '@/lib/api';

// queryKey 'orders': es privado, se borra del caché al cerrar sesión.
export const orderQuery = (id: string) =>
  ({
    queryKey: ['orders', id],
    queryFn: () => request(`/orders/${encodeURIComponent(id)}`, orderDetailSchema, { auth: true }),
  }) as const;

export const useOrder = (id: string) => useQuery(orderQuery(id));
