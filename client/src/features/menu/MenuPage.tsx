import { useMemo } from 'react';
import { Outlet } from 'react-router';
import type { MenuResponse } from '@burger/shared';
import { AppHeader } from '@/app/AppHeader';
import { Button } from '@/components/ui/button';
import { CartBar } from '@/features/cart/CartBar';
import { ActiveOrderBanner } from '@/features/orders/ActiveOrderBanner';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { CategoryNav } from './CategoryNav';
import { ProductCard } from './ProductCard';
import { StoreHero } from './StoreHero';
import { useMenu } from './queries';

// Página principal. El personalizador (/menu/:slug) y el carrito (/carrito)
// se renderizan en el <Outlet /> como overlays encima del menú.
export function MenuPage() {
  const menu = useMenu();
  const { count } = useCartSummary();

  let content;
  if (menu.data) {
    content = <Menu menu={menu.data} />;
  } else if (menu.isError) {
    content = (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="text-lg font-semibold">No pudimos cargar el menú.</p>
        <p className="text-ink-muted">Revisá tu conexión y probá de nuevo.</p>
        <Button className="rounded-full" onClick={() => void menu.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  } else {
    content = <MenuSkeleton />;
  }

  return (
    <div className="min-h-dvh pb-24 md:pb-12">
      <AppHeader />
      <ActiveOrderBanner />
      {menu.data && !menu.data.store.isOpen && (
        <div className="bg-accent-700 text-white">
          <p className="mx-auto max-w-6xl px-4 py-2.5 text-sm sm:px-6">
            <strong>Estamos cerrados en este momento.</strong> Podés mirar el menú y armar tu
            pedido; vas a poder confirmarlo cuando abramos.
          </p>
        </div>
      )}
      {content}
      <p className="sr-only" aria-live="polite">
        {count > 0 ? `Tu pedido tiene ${count} ${count === 1 ? 'producto' : 'productos'}` : ''}
      </p>
      <CartBar />
      <Outlet />
    </div>
  );
}

function Menu({ menu }: { menu: MenuResponse }) {
  const { store, categories } = menu;
  // Las categorías ya vienen ordenadas y solo las que tienen productos.
  const sections = useMemo(
    () => categories.map((c) => ({ id: c.slug, title: c.name, items: c.products })),
    [categories],
  );
  const popular = useMemo(
    () => categories.flatMap((c) => c.products).filter((p) => p.badges.includes('popular')),
    [categories],
  );
  const navSections = useMemo(
    () => [
      ...(popular.length > 0 ? [{ id: 'mas-pedidos', title: 'Más pedidos' }] : []),
      ...sections.map(({ id, title }) => ({ id, title })),
    ],
    [popular, sections],
  );

  return (
    <>
      <StoreHero store={store} imageUrl={popular[0]?.imageUrl ?? null} />
      <CategoryNav sections={navSections} />
      <main className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        {popular.length > 0 && (
          <section
            id="mas-pedidos"
            aria-labelledby="mas-pedidos-title"
            className="scroll-mt-20 pt-10 sm:pt-12"
          >
            <SectionTitle id="mas-pedidos-title" title="Más pedidos" count={popular.length} />
            {/* Carrusel en todos los tamaños: con pocos productos no deja huecos. */}
            <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8">
              {popular.map((p) => (
                <li key={p.id} className="w-60 shrink-0 snap-start sm:w-64">
                  <ProductCard product={p} stacked />
                </li>
              ))}
            </ul>
          </section>
        )}
        {sections.map((s) => (
          <section
            key={s.id}
            id={s.id}
            aria-labelledby={`${s.id}-title`}
            className="scroll-mt-20 pt-12 sm:pt-14"
          >
            <SectionTitle id={`${s.id}-title`} title={s.title} count={s.items.length} />
            <ul className="grid gap-4 md:grid-cols-2 lg:gap-5 xl:grid-cols-3">
              {s.items.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}

function SectionTitle({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <div className="mb-5 flex items-baseline gap-3">
      <h2 id={id} className="text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <span className="text-sm font-medium text-ink-muted tabular-nums" aria-hidden>
        {count}
      </span>
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el menú">
      <div className="h-72 animate-pulse bg-bone" />
      <div className="mx-auto grid max-w-6xl gap-3 px-4 pt-10 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-card bg-bone md:h-72" />
        ))}
      </div>
    </div>
  );
}
