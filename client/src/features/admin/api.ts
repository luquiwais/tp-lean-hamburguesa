import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  adminCategorySchema,
  adminOrdersPageSchema,
  adminProductSchema,
  adminSettingsSchema,
  dashboardSchema,
  orderDetailSchema,
  type AdminOrdersPage,
  type AdminProduct,
  type AdminSettings,
  type OrderStatus,
  type ProductUpdate,
  type SettingsUpdate,
} from '@burger/shared';
import { request } from '@/lib/api';

// Todo /api/admin/* va con el token; el back exige rol admin (si no, 403).
// queryKey 'admin': privado, se borra del caché al cerrar sesión.
export const adminKeys = {
  dashboard: ['admin', 'dashboard'],
  activeOrders: ['admin', 'orders', 'active'],
  order: (id: string) => ['admin', 'order', id],
  settings: ['admin', 'settings'],
  products: ['admin', 'products'],
  categories: ['admin', 'categories'],
} as const;

const get = <T>(path: string, schema: { parse: (d: unknown) => T }) =>
  request(`/admin${path}`, schema, { auth: true });

export const useDashboard = () =>
  useQuery({
    queryKey: adminKeys.dashboard,
    queryFn: () => get('/dashboard', dashboardSchema),
    refetchInterval: 30_000,
  });

// Vista de cocina: todo lo no terminado, los más viejos primero.
export const useActiveOrders = () =>
  useQuery({
    queryKey: adminKeys.activeOrders,
    queryFn: () => get('/orders?active=true&pageSize=100', adminOrdersPageSchema),
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
    staleTime: 0,
  });

export const useAdminOrder = (id: string | null) =>
  useQuery({
    queryKey: adminKeys.order(id ?? ''),
    queryFn: () => get(`/orders/${encodeURIComponent(id!)}`, orderDetailSchema),
    enabled: id !== null,
    refetchInterval: 5_000,
    refetchIntervalInBackground: true,
    staleTime: 0,
  });

// Cambio de estado optimista: la card se mueve de columna al instante y
// vuelve a su lugar si el back lo rechaza (transición inválida o concurrente: 409).
export function useChangeStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      request(`/admin/orders/${encodeURIComponent(id)}/status`, orderDetailSchema, {
        method: 'PATCH',
        body: { status },
        auth: true,
      }),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: adminKeys.activeOrders });
      const previous = qc.getQueryData<AdminOrdersPage>(adminKeys.activeOrders);
      qc.setQueryData<AdminOrdersPage>(
        adminKeys.activeOrders,
        (page) =>
          page && {
            ...page,
            items: page.items.map((o) => (o.id === id ? { ...o, status } : o)),
          },
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.activeOrders, ctx.previous);
    },
    onSuccess: (order) => qc.setQueryData(adminKeys.order(order.id), order),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: adminKeys.activeOrders });
      void qc.invalidateQueries({ queryKey: adminKeys.dashboard });
    },
  });
}

export const useSettings = () =>
  useQuery({ queryKey: adminKeys.settings, queryFn: () => get('/settings', adminSettingsSchema) });

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SettingsUpdate) =>
      request('/admin/settings', adminSettingsSchema, { method: 'PATCH', body, auth: true }),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: adminKeys.settings });
      const previous = qc.getQueryData<AdminSettings>(adminKeys.settings);
      qc.setQueryData<AdminSettings>(adminKeys.settings, (s) => s && { ...s, ...body });
      return { previous };
    },
    onError: (_e, _b, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.settings, ctx.previous);
    },
    onSuccess: (settings) => qc.setQueryData(adminKeys.settings, settings),
    // El back invalida su caché del menú; el front refresca el suyo.
    onSettled: () => void qc.invalidateQueries({ queryKey: ['menu'] }),
  });
}

export const useAdminProducts = () =>
  useQuery({
    queryKey: adminKeys.products,
    queryFn: () => get('/products', z.array(adminProductSchema)),
  });

export const useAdminCategories = () =>
  useQuery({
    queryKey: adminKeys.categories,
    queryFn: () => get('/categories', z.array(adminCategorySchema)),
  });

const replaceProduct = (list: AdminProduct[] | undefined, product: AdminProduct) =>
  list?.map((p) => (p.id === product.id ? product : p));

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ProductUpdate }) =>
      request(`/admin/products/${encodeURIComponent(id)}`, adminProductSchema, {
        method: 'PATCH',
        body,
        auth: true,
      }),
    onMutate: async ({ id, body }) => {
      await qc.cancelQueries({ queryKey: adminKeys.products });
      const previous = qc.getQueryData<AdminProduct[]>(adminKeys.products);
      qc.setQueryData<AdminProduct[]>(adminKeys.products, (list) =>
        list?.map((p) => (p.id === id ? { ...p, ...body } : p)),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.products, ctx.previous);
    },
    onSuccess: (product) =>
      qc.setQueryData<AdminProduct[]>(adminKeys.products, (list) => replaceProduct(list, product)),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['menu'] });
      void qc.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function useUploadImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => {
      const form = new FormData();
      form.append('image', file);
      return request(`/admin/products/${encodeURIComponent(id)}/image`, adminProductSchema, {
        method: 'POST',
        body: form,
        auth: true,
      });
    },
    onSuccess: (product) => {
      qc.setQueryData<AdminProduct[]>(adminKeys.products, (list) => replaceProduct(list, product));
      void qc.invalidateQueries({ queryKey: ['menu'] });
      void qc.invalidateQueries({ queryKey: ['product'] });
    },
  });
}
