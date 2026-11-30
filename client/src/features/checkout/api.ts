import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { z } from 'zod';
import {
  createOrderSchema,
  orderDetailSchema,
  quoteResponseSchema,
  type QuoteRequest,
} from '@burger/shared';
import { request } from '@/lib/api';

// Lo que manda el front (antes de los defaults/transforms del schema).
export type CreateOrderBody = z.input<typeof createOrderSchema>;

export const checkoutApi = {
  // Público: el back recalcula todo desde la DB (precios, envío, cupón).
  quote: (body: QuoteRequest, signal?: AbortSignal) =>
    request('/orders/quote', quoteResponseSchema, { method: 'POST', body, signal }),
  createOrder: (body: CreateOrderBody) =>
    request('/orders', orderDetailSchema, { method: 'POST', body, auth: true }),
};

// Cotización en vivo. Mientras recotiza (cambio de modalidad o cupón) se
// sigue mostrando la anterior (stale-while-revalidate).
export function useQuote(input: QuoteRequest | null) {
  return useQuery({
    queryKey: ['quote', input],
    queryFn: ({ signal }) => checkoutApi.quote(input!, signal),
    enabled: input !== null,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}
