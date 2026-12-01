import { useMemo, useRef, useState } from 'react';
import { Camera, Check, Loader2, Pencil, Plus } from 'lucide-react';
import { cn } from 'cn';
import { onlyDigits, type AdminProduct } from '@burger/shared';
import { BadgePill } from '@/components/BadgePill';
import { ProductImage } from '@/components/ProductImage';
import { Switch } from '@/components/Switch';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { formatARS } from '@/lib/format';
import { toast, toastError } from '@/lib/toast';
import { CategoriesCard } from './CategoriesCard';
import { ProductFormSheet } from './ProductFormSheet';
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  useAdminCategories,
  useAdminProducts,
  useUpdateProduct,
  useUploadImage,
} from './api';
import { PageSpinner, PageTitle } from './AdminLayout';

// /admin/productos: disponibilidad (agotado), precio e imagen por producto.
// Cada cambio impacta al instante en el menú público (el back invalida su caché).
export function ProductsPage() {
  const products = useAdminProducts();
  const categories = useAdminCategories();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AdminProduct | 'new' | null>(null);

  const groups = useMemo(() => {
    if (!products.data || !categories.data) return [];
    const q = query.trim().toLowerCase();
    return (
      [...categories.data]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((c) => ({
          category: c,
          items: products.data
            .filter((p) => p.categoryId === c.id && (!q || p.name.toLowerCase().includes(q)))
            .sort((a, b) => a.sortOrder - b.sortOrder),
        }))
        // Sin búsqueda se muestran también las categorías vacías (recién creadas).
        .filter((g) => g.items.length > 0 || !q)
    );
  }, [products.data, categories.data, query]);

  return (
    <>
      <PageTitle title="Productos">
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar producto"
            aria-label="Buscar producto"
            className="h-10 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15 sm:w-64 sm:flex-none"
          />
          <Button className="h-10 rounded-full" onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden />
            Nuevo producto
          </Button>
        </div>
      </PageTitle>
      <ProductFormSheet target={editing} onClose={() => setEditing(null)} />
      {products.isPending || categories.isPending ? (
        <PageSpinner />
      ) : products.isError || categories.isError ? (
        <p className="py-16 text-center font-semibold">No pudimos cargar los productos.</p>
      ) : (
        <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-6">
            {groups.map(({ category, items }) => (
              <section key={category.id} aria-labelledby={`cat-${category.id}`}>
                <h2
                  id={`cat-${category.id}`}
                  className="mb-2 text-sm font-semibold tracking-widest text-ink-muted uppercase"
                >
                  {category.name}
                  {!category.isActive && ' (oculta)'}
                </h2>
                {items.length === 0 ? (
                  <p className="rounded-card border border-dashed border-line px-4 py-6 text-center text-sm text-ink-muted">
                    Sin productos todavía.
                  </p>
                ) : (
                  <ul className="divide-y divide-line overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-line">
                    {items.map((p) => (
                      <ProductRow key={p.id} product={p} onEdit={() => setEditing(p)} />
                    ))}
                  </ul>
                )}
              </section>
            ))}
            {groups.length === 0 && (
              <p className="py-10 text-center text-ink-muted">Ningún producto coincide.</p>
            )}
          </div>
          <aside className="2xl:sticky 2xl:top-20">
            <CategoriesCard />
          </aside>
        </div>
      )}
    </>
  );
}

const saveError = (err: unknown) =>
  toastError(err instanceof ApiError ? err.message : 'No se pudo guardar. Probá de nuevo.');

function ProductRow({ product, onEdit }: { product: AdminProduct; onEdit: () => void }) {
  const update = useUpdateProduct();

  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 p-3 transition-colors hover:bg-bone/40 sm:flex-nowrap sm:p-4',
        !product.isActive && 'opacity-60',
      )}
    >
      <ImageUpload product={product} />
      {/* Toda la zona de texto abre el editor. */}
      <button
        type="button"
        onClick={onEdit}
        className="min-w-0 flex-1 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <span className="flex flex-wrap items-center gap-2 font-semibold">
          {product.name}
          {product.badges.map((b) => (
            <BadgePill key={b} badge={b} />
          ))}
          {!product.isActive && (
            <span className="rounded-full bg-ink px-2 py-0.5 text-xs text-white">Dado de baja</span>
          )}
        </span>
        <span className="line-clamp-1 text-sm text-ink-muted">
          {product.description || 'Sin descripción'}
        </span>
      </button>
      <PriceInput
        product={product}
        onSave={(basePrice) =>
          update.mutate(
            { id: product.id, body: { basePrice } },
            {
              onSuccess: () =>
                toast(`${product.name}: precio actualizado a ${formatARS(basePrice)}`),
              onError: saveError,
            },
          )
        }
      />
      <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
        <span
          className={cn(
            'w-16 text-right font-semibold',
            product.isAvailable ? 'text-brand-700' : 'text-accent-700',
          )}
        >
          {product.isAvailable ? 'Disponible' : 'Agotado'}
        </span>
        <Switch
          checked={product.isAvailable}
          onCheckedChange={(isAvailable) =>
            update.mutate(
              { id: product.id, body: { isAvailable } },
              {
                onSuccess: () =>
                  toast(
                    isAvailable
                      ? `${product.name} vuelve a estar disponible`
                      : `${product.name} figura como agotado en el menú`,
                  ),
                onError: saveError,
              },
            )
          }
          label={`${product.name} disponible`}
        />
      </label>
      <Button variant="outline" size="sm" className="h-9 shrink-0 rounded-full" onClick={onEdit}>
        <Pencil className="size-3.5" aria-hidden />
        Editar
      </Button>
    </li>
  );
}

// Precio editable en línea: guarda al salir del campo o con Enter.
function PriceInput({ product, onSave }: { product: AdminProduct; onSave: (n: number) => void }) {
  const [value, setValue] = useState(String(product.basePrice));
  const [saved, setSaved] = useState(false);
  const [lastProp, setLastProp] = useState(product.basePrice);
  // Si el precio cambia desde afuera (refetch), se sincroniza el campo.
  if (lastProp !== product.basePrice) {
    setLastProp(product.basePrice);
    setValue(String(product.basePrice));
  }

  const commit = () => {
    const n = Number(onlyDigits(value));
    if (!value || n === product.basePrice || n > 10_000_000) {
      setValue(String(product.basePrice));
      return;
    }
    onSave(n);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="relative flex shrink-0 items-center">
      <span className="pointer-events-none absolute left-3 text-sm text-ink-muted">$</span>
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(onlyDigits(e.target.value).slice(0, 8))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        aria-label={`Precio de ${product.name}`}
        title={formatARS(product.basePrice)}
        className="h-10 w-28 rounded-xl border border-line bg-white pr-8 pl-6 text-right text-sm font-semibold tabular-nums outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15"
      />
      {saved && (
        <Check className="absolute right-2.5 size-4 text-brand-600" aria-label="Precio guardado" />
      )}
    </div>
  );
}

function ImageUpload({ product }: { product: AdminProduct }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadImage();

  function onFile(file: File | undefined) {
    if (!file) return;
    // Chequeo rápido para no subir de más; el back valida el contenido real.
    if (!IMAGE_TYPES.includes(file.type)) return toastError('Subí una imagen JPG, PNG o WebP.');
    if (file.size > MAX_IMAGE_BYTES) return toastError('La imagen supera los 2 MB.');
    upload.mutate(
      { id: product.id, file },
      {
        onSuccess: () => toast(`Imagen de ${product.name} actualizada`),
        onError: (err) =>
          toastError(err instanceof ApiError ? err.message : 'No se pudo subir la imagen.'),
      },
    );
  }

  // El input va fuera del botón: su click() no tiene que volver a disparar el del botón.
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={upload.isPending}
        className="group relative size-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-line focus-visible:outline-2 focus-visible:outline-brand-600"
        aria-label={`Cambiar la imagen de ${product.name}`}
      >
        <ProductImage src={product.imageUrl} product={product} />
        <span
          className={cn(
            'absolute inset-0 grid place-items-center bg-ink/55 text-white transition-opacity',
            upload.isPending
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
          )}
        >
          {upload.isPending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Camera className="size-5" aria-hidden />
          )}
        </span>
        {/* Siempre visible: que se note que la foto se puede cambiar. */}
        {!upload.isPending && (
          <span className="absolute right-0.5 bottom-0.5 grid size-5 place-items-center rounded-full bg-white text-ink shadow ring-1 ring-line group-hover:opacity-0">
            <Camera className="size-3" aria-hidden />
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="hidden"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </>
  );
}
