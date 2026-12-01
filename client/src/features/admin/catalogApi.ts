import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  adminCategorySchema,
  adminModifierGroupSchema,
  adminProductSchema,
  type AdminCategory,
  type AdminProduct,
  type CategoryUpdate,
  type ProductInput,
} from '@burger/shared';
import { request } from '@/lib/api';
import { adminKeys } from './api';

// ABM del catálogo. Cada cambio invalida también el menú público del front
// (el back ya invalida su propio caché).

const groupsKey = ['admin', 'modifier-groups'] as const;

export const useModifierGroups = () =>
  useQuery({
    queryKey: groupsKey,
    queryFn: () =>
      request('/admin/modifier-groups', z.array(adminModifierGroupSchema), { auth: true }),
  });

function useInvalidateCatalog() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: adminKeys.products });
    void qc.invalidateQueries({ queryKey: adminKeys.categories });
    void qc.invalidateQueries({ queryKey: groupsKey });
    void qc.invalidateQueries({ queryKey: ['menu'] });
    void qc.invalidateQueries({ queryKey: ['product'] });
  };
}

// Alta o edición completa desde el formulario.
export function useSaveProduct() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, body }: { id: string | null; body: ProductBody }) =>
      id
        ? request(`/admin/products/${encodeURIComponent(id)}`, adminProductSchema, {
            method: 'PATCH',
            body,
            auth: true,
          })
        : request('/admin/products', adminProductSchema, { method: 'POST', body, auth: true }),
    onSettled: invalidate,
  });
}

// Lo que manda el formulario (precio en pesos enteros; el slug lo genera el back).
export type ProductBody = Pick<
  ProductInput,
  | 'categoryId'
  | 'name'
  | 'description'
  | 'basePrice'
  | 'type'
  | 'badges'
  | 'isAvailable'
  | 'modifierGroupIds'
>;

// Baja lógica (sale del menú; los pedidos viejos lo conservan) o reactivación.
export function useSetProductActive() {
  const qc = useQueryClient();
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const path = `/admin/products/${encodeURIComponent(id)}`;
      if (active) {
        await request(path, adminProductSchema, {
          method: 'PATCH',
          body: { isActive: true },
          auth: true,
        });
      } else {
        await request(path, null, { method: 'DELETE', auth: true });
      }
    },
    onMutate: async ({ id, active }) => {
      await qc.cancelQueries({ queryKey: adminKeys.products });
      const previous = qc.getQueryData<AdminProduct[]>(adminKeys.products);
      qc.setQueryData<AdminProduct[]>(adminKeys.products, (list) =>
        list?.map((p) => (p.id === id ? { ...p, isActive: active } : p)),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.products, ctx.previous);
    },
    onSettled: invalidate,
  });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: (body: { name: string; sortOrder: number }) =>
      request('/admin/categories', adminCategorySchema, { method: 'POST', body, auth: true }),
    onSettled: invalidate,
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  const invalidate = useInvalidateCatalog();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CategoryUpdate }) =>
      request(`/admin/categories/${encodeURIComponent(id)}`, adminCategorySchema, {
        method: 'PATCH',
        body,
        auth: true,
      }),
    onMutate: async ({ id, body }) => {
      await qc.cancelQueries({ queryKey: adminKeys.categories });
      const previous = qc.getQueryData<AdminCategory[]>(adminKeys.categories);
      qc.setQueryData<AdminCategory[]>(adminKeys.categories, (list) =>
        list?.map((c) => (c.id === id ? { ...c, ...body } : c)),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(adminKeys.categories, ctx.previous);
    },
    onSettled: invalidate,
  });
}
