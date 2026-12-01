import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  adminModifierGroupSchema,
  type AdminModifierGroup,
  type ModifierUpdate,
} from '@burger/shared';
import { request } from '@/lib/api';

// ABM de grupos de opciones (pan, acompañamiento, extras...) y sus opciones.
// La lectura usa useModifierGroups de catalogApi.ts (misma queryKey).

export const groupsKey = ['admin', 'modifier-groups'] as const;

const modifierSchema = adminModifierGroupSchema.shape.modifiers.element;

export type GroupBody = {
  name: string;
  description: string;
  minSelect: number;
  maxSelect: number;
};

export type ModifierBody = {
  name: string;
  priceDelta: number;
  maxQuantity: number;
  isDefault: boolean;
  isAvailable: boolean;
};

// Cada cambio impacta en el personalizador público y en los productos del admin.
function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: groupsKey });
    void qc.invalidateQueries({ queryKey: ['admin', 'products'] });
    void qc.invalidateQueries({ queryKey: ['menu'] });
    void qc.invalidateQueries({ queryKey: ['product'] });
  };
}

// Alta (id null) o edición de un grupo.
export function useSaveGroup() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id: string | null; body: GroupBody }) =>
      id
        ? request(`/admin/modifier-groups/${encodeURIComponent(id)}`, adminModifierGroupSchema, {
            method: 'PATCH',
            body,
            auth: true,
          })
        : request('/admin/modifier-groups', adminModifierGroupSchema, {
            method: 'POST',
            body,
            auth: true,
          }),
    onSettled: invalidate,
  });
}

export function useCreateModifier() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      groupId,
      body,
    }: {
      groupId: string;
      body: ModifierBody & { sortOrder: number };
    }) =>
      request(
        `/admin/modifier-groups/${encodeURIComponent(groupId)}/modifiers`,
        adminModifierGroupSchema,
        { method: 'POST', body, auth: true },
      ),
    onSettled: invalidate,
  });
}

// Edición de una opción. Optimista: el switch de "Disponible" o "Por defecto"
// cambia al instante y vuelve atrás si el back lo rechaza.
export function useUpdateModifier() {
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: ModifierUpdate }) =>
      request(`/admin/modifiers/${encodeURIComponent(id)}`, modifierSchema, {
        method: 'PATCH',
        body,
        auth: true,
      }),
    onMutate: async ({ id, body }) => {
      await qc.cancelQueries({ queryKey: groupsKey });
      const previous = qc.getQueryData<AdminModifierGroup[]>(groupsKey);
      qc.setQueryData<AdminModifierGroup[]>(groupsKey, (groups) =>
        groups?.map((g) => ({
          ...g,
          modifiers: g.modifiers.map((m) => (m.id === id ? { ...m, ...body } : m)),
        })),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(groupsKey, ctx.previous);
    },
    onSettled: invalidate,
  });
}
