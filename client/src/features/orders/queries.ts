import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { orderDetailSchema, orderSummarySchema, type OrderStatus } from '@burger/shared';
import { request } from '@/lib/api';
import { FINAL_STATUSES } from './status';

// Seguimiento: polling cada 10 s mientras el pedido siga activo (docs/api.md).
const POLL_MS = 10_000;
const isActive = (status: OrderStatus | undefined) =>
  status !== undefined && !FINAL_STATUSES.includes(status);

// queryKey 'orders': es privado, se borra del caché al cerrar sesión.
export const orderQuery = (id: string) =>
  ({
    queryKey: ['orders', id],
    queryFn: () => request(`/orders/${encodeURIComponent(id)}`, orderDetailSchema, { auth: true }),
  }) as const;

export const useOrder = (id: string) =>
  useQuery({
    ...orderQuery(id),
    // Con la pestaña oculta no se consulta (refetchIntervalInBackground: false);
    // al volver, refetchOnWindowFocus lo pone al día.
    refetchInterval: (query) => (isActive(query.state.data?.status) ? POLL_MS : false),
  });

export const myOrdersQuery = {
  queryKey: ['orders', 'mine'],
  queryFn: () => request('/orders/mine', z.array(orderSummarySchema), { auth: true }),
} as const;

export const useMyOrders = (enabled = true) =>
  useQuery({
    ...myOrdersQuery,
    enabled,
    // Si hay alguno en curso, la lista también se mantiene al día.
    refetchInterval: (query) =>
      query.state.data?.some((o) => isActive(o.status)) ? POLL_MS * 3 : false,
  });

export function useCancelOrder(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      request(`/orders/${encodeURIComponent(id)}/cancel`, orderDetailSchema, {
        method: 'POST',
        auth: true,
      }),
    onSuccess: (order) => {
      queryClient.setQueryData(orderQuery(id).queryKey, order);
      void queryClient.invalidateQueries({ queryKey: myOrdersQuery.queryKey });
    },
  });
}
