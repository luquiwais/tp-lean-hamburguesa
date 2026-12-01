import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  MAX_ITEM_QUANTITY,
  type MenuResponse,
  type ProductDetail,
  type Selection,
} from '@burger/shared';
import { queryClient } from '@/lib/queryClient';
import { toast } from '@/lib/toast';

// El carrito guarda solo ids y cantidades; nombres y precios se derivan del
// detalle vigente de cada producto (useCartSummary), así nunca muestra un
// precio viejo. Persistido en localStorage: sobrevive a recargar y a
// loguearse en el checkout, y se manda al back recién en POST /orders.
export type CartItem = {
  id: string;
  productId: string;
  // El detalle se pide por slug (GET /api/products/:slug).
  productSlug: string;
  quantity: number;
  selections: Selection[];
  notes: string;
};

type NewItem = Omit<CartItem, 'id'>;

type CartState = {
  items: CartItem[];
  add: (item: NewItem) => void;
  update: (id: string, item: NewItem) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const selectionKey = (selections: Selection[]) =>
  selections
    .map((s) => `${s.modifierId}:${s.quantity}`)
    .sort()
    .join(',');

// Mismo producto, misma personalización y mismas notas => misma línea.
const sameLine = (a: NewItem, b: NewItem) =>
  a.productId === b.productId &&
  a.notes === b.notes &&
  selectionKey(a.selections) === selectionKey(b.selections);

const clampQty = (n: number) => Math.min(Math.max(1, n), MAX_ITEM_QUANTITY);

// Nombre para los avisos, sacado del caché (detalle o menú ya cargados).
function productName(slug: string): string {
  const detail = queryClient.getQueryData<ProductDetail>(['product', slug]);
  if (detail) return detail.name;
  const menu = queryClient.getQueryData<MenuResponse>(['menu']);
  return menu?.categories.flatMap((c) => c.products).find((p) => p.slug === slug)?.name ?? '';
}

const goToCart = () => void import('@/app/router').then((m) => m.router.navigate('/carrito'));

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => {
        set(({ items }) => {
          const existing = items.find((i) => sameLine(i, item));
          if (!existing) return { items: [...items, { ...item, id: crypto.randomUUID() }] };
          return {
            items: items.map((i) =>
              i === existing ? { ...i, quantity: clampQty(i.quantity + item.quantity) } : i,
            ),
          };
        });
        const name = productName(item.productSlug);
        toast(`Agregaste ${item.quantity} × ${name || 'producto'}`, {
          action: { label: 'Ver pedido', onClick: goToCart },
        });
      },
      update: (id, item) =>
        set(({ items }) => ({ items: items.map((i) => (i.id === id ? { ...item, id } : i)) })),
      setQuantity: (id, quantity) =>
        set(({ items }) => ({
          items: items.map((i) => (i.id === id ? { ...i, quantity: clampQty(quantity) } : i)),
        })),
      // Eliminar con "Deshacer": vuelve a su mismo lugar en el carrito.
      remove: (id) => {
        const items = get().items;
        const index = items.findIndex((i) => i.id === id);
        if (index < 0) return;
        const removed = items[index]!;
        set({ items: items.filter((i) => i.id !== id) });
        toast(`Sacaste ${productName(removed.productSlug) || 'el producto'}`, {
          action: {
            label: 'Deshacer',
            onClick: () =>
              set(({ items: now }) => ({
                items: [...now.slice(0, index), removed, ...now.slice(index)],
              })),
          },
          duration: 5000,
        });
      },
      clear: () => set({ items: [] }),
    }),
    {
      name: 'burger-cart',
      // v1 eran ítems del catálogo mock (sin productSlug ni ids reales): se descartan.
      version: 2,
      migrate: () => ({ items: [] }) as unknown as CartState,
    },
  ),
);
