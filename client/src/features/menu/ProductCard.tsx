import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { cn } from 'cn';
import type { ProductSummary } from '@burger/shared';
import { BadgePill } from '@/components/BadgePill';
import { ProductImage } from '@/components/ProductImage';
import { formatARS } from '@/lib/format';
import { useCart } from '@/features/cart/store';
import { prefetchProduct } from './queries';

type Props = {
  product: ProductSummary;
  /** Ilustración arriba (carrusel "Más pedidos"). */
  stacked?: boolean;
};

const plusClass =
  'grid size-10 place-items-center rounded-full bg-white text-ink shadow-md ring-1 ring-line transition-colors group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600';

// Fila compacta (texto a la izquierda, ilustración cuadrada a la derecha) en
// todos los tamaños: el menú se scrollea la mitad que con tarjetas altas.
// Toda la tarjeta abre el personalizador (link estirado). Todas tienen "+":
// agrega directo si no hay opciones obligatorias; si las hay, abre el personalizador.
export function ProductCard({ product, stacked = false }: Props) {
  const add = useCart((s) => s.add);
  const queryClient = useQueryClient();
  const quickAdd = product.isAvailable && !product.hasRequiredModifiers;
  const prefetch = () => prefetchProduct(queryClient, product.slug);

  return (
    <article
      onPointerEnter={prefetch}
      onFocus={prefetch}
      className={cn(
        'group relative flex h-full rounded-card border border-line bg-white transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand-600 motion-reduce:hover:translate-y-0',
        stacked ? 'flex-col gap-3 p-3' : 'items-stretch gap-4 p-4',
        !product.isAvailable && 'opacity-75',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h3 className="text-base leading-snug font-semibold tracking-tight">
          <Link
            to={`/menu/${product.slug}`}
            className="outline-none after:absolute after:inset-0 after:rounded-card"
          >
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">{product.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
          <span className="font-semibold tabular-nums">{formatARS(product.basePrice)}</span>
          {product.badges.map((badge) => (
            <BadgePill key={badge} badge={badge} />
          ))}
        </div>
      </div>

      <div
        className={cn(
          'relative shrink-0 overflow-hidden rounded-xl bg-bone',
          stacked ? 'order-first aspect-[4/3] w-full' : 'size-28 self-center sm:size-32',
        )}
      >
        <ProductImage
          src={product.imageUrl}
          product={product}
          className={cn(
            'transition-transform duration-300 group-hover:scale-105 motion-reduce:group-hover:scale-100',
            !product.isAvailable && 'grayscale',
          )}
        />
        {!product.isAvailable && (
          <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-1 text-center text-xs font-semibold text-white">
            Agotado
          </span>
        )}
        {product.isAvailable &&
          (quickAdd ? (
            <button
              type="button"
              onClick={() =>
                add({
                  productId: product.id,
                  productSlug: product.slug,
                  quantity: 1,
                  selections: [],
                  notes: '',
                })
              }
              className={cn(
                plusClass,
                'absolute right-2 bottom-2 z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 active:scale-95',
              )}
              aria-label={`Agregar ${product.name} al pedido`}
            >
              <Plus className="size-5" aria-hidden />
            </button>
          ) : (
            // Decorativo: el click cae en el link estirado y abre el personalizador.
            <span
              aria-hidden
              className={cn(plusClass, 'pointer-events-none absolute right-2 bottom-2')}
            >
              <Plus className="size-5" />
            </span>
          ))}
      </div>
    </article>
  );
}
