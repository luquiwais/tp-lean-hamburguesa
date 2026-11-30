import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { unitPrice, validateSelections, type ProductDetail } from '@burger/shared';
import { ApiError } from '@/lib/api';
import { productQuery } from '@/features/menu/queries';
import { useCart } from './store';

// Cruza el carrito (ids) con el detalle vigente de cada producto: nombre,
// resumen de la personalización, precio y si la línea sigue siendo válida
// (producto o modificador agotado o dado de baja => hay que editarla o sacarla).
// Comparte caché con el personalizador (queryKey ['product', slug]): lo que se
// acaba de agregar no vuelve a pedirse.
export function useCartSummary() {
  const items = useCart((s) => s.items);
  const slugs = useMemo(() => [...new Set(items.map((i) => i.productSlug))], [items]);

  const details = useQueries({
    queries: slugs.map(productQuery),
    combine: (results) => ({
      bySlug: new Map(
        results.flatMap((r, i) => (r.data ? [[slugs[i], r.data] as const] : [])),
      ) as Map<string, ProductDetail>,
      // Un 404 = producto dado de baja: cuenta como resuelto (línea inválida).
      ready: results.every(
        (r) => r.isSuccess || (r.error instanceof ApiError && r.error.status === 404),
      ),
    }),
  });

  return useMemo(() => {
    const lines = items.map((item) => {
      const found = details.bySlug.get(item.productSlug);
      // Si el slug ahora apunta a otro producto, la línea vieja ya no vale.
      const product = found?.id === item.productId ? found : undefined;
      if (!product) return { item, product, summary: '', total: 0, valid: false };

      const modifiers = new Map(
        product.modifierGroups.flatMap((g) => g.modifiers.map((m) => [m.id, m.name])),
      );
      const summary = item.selections
        .map((s) => {
          const name = modifiers.get(s.modifierId);
          return name && (s.quantity > 1 ? `${name} ×${s.quantity}` : name);
        })
        .filter(Boolean)
        .join(' · ');
      const valid =
        product.isAvailable && validateSelections(product, item.selections).length === 0;
      return {
        item,
        product,
        summary,
        total: unitPrice(product, item.selections) * item.quantity,
        valid,
      };
    });

    return {
      lines,
      ready: details.ready,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: lines.reduce((sum, l) => sum + (l.valid ? l.total : 0), 0),
      hasInvalid: details.ready && lines.some((l) => !l.valid),
    };
  }, [items, details]);
}
