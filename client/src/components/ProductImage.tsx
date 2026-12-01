import { UtensilsCrossed } from 'lucide-react';
import { cn } from 'cn';
import { ProductIllustration } from '@/features/illustrations/ProductIllustration';
import type { IllustratedProduct } from '@/features/illustrations/recipes';

type Props = {
  src: string | null;
  alt?: string;
  className?: string;
  eager?: boolean;
  /** Si no hay foto, se dibuja la ilustración del producto (en vez del ícono). */
  product?: IllustratedProduct;
};

// Foto del producto (si se subió desde el admin) o su ilustración. Sin datos
// del producto, un placeholder neutro.
export function ProductImage({ src, alt = '', className, eager = false, product }: Props) {
  if (!src && product) {
    return (
      <div
        className={cn(
          'size-full bg-bone bg-[radial-gradient(circle_at_50%_60%,#ffffff_0%,transparent_70%)] p-[8%]',
          className,
        )}
      >
        <ProductIllustration product={product} mode="card" />
      </div>
    );
  }
  if (!src) {
    return (
      <div className={cn('grid size-full place-items-center bg-bone text-ink-muted/40', className)}>
        <UtensilsCrossed className="size-1/3 max-h-10 max-w-10" aria-hidden />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('size-full object-cover', className)}
    />
  );
}
