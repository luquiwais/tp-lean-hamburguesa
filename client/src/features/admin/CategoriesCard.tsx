import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { AdminCategory } from '@burger/shared';
import { Switch } from '@/components/Switch';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { toast } from '@/lib/toast';
import { useAdminCategories } from './api';
import { useCreateCategory, useUpdateCategory } from './catalogApi';

// Categorías: crear, renombrar en línea y ocultar (baja = isActive false).
export function CategoriesCard() {
  const { data } = useAdminCategories();
  const create = useCreateCategory();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const sorted = [...(data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    const sortOrder = (sorted.at(-1)?.sortOrder ?? 0) + 10; // al final
    create.mutate(
      { name: name.trim(), sortOrder },
      {
        onSuccess: (cat) => {
          setName('');
          toast(`Creaste la categoría ${cat.name}`);
        },
        onError: (err) =>
          setError(err instanceof ApiError ? err.message : 'No se pudo crear la categoría.'),
      },
    );
  }

  return (
    <section className="rounded-card bg-white p-4 shadow-sm ring-1 ring-line sm:p-5">
      <h2 className="mb-3 text-lg font-bold">Categorías</h2>
      <ul className="mb-4 flex flex-col gap-2">
        {sorted.map((c) => (
          <CategoryRow key={c.id} category={c} />
        ))}
      </ul>
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Nueva categoría"
          aria-label="Nombre de la nueva categoría"
          className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15"
        />
        <Button
          type="submit"
          variant="outline"
          className="h-10 rounded-xl"
          disabled={!name.trim() || create.isPending}
        >
          <Plus className="size-4" aria-hidden />
          Agregar
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-accent-700">
          {error}
        </p>
      )}
    </section>
  );
}

function CategoryRow({ category }: { category: AdminCategory }) {
  const update = useUpdateCategory();
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    const next = name.trim();
    if (!next || next === category.name) return setName(category.name);
    update.mutate(
      { id: category.id, body: { name: next } },
      {
        onError: (err) => {
          setName(category.name);
          setError(err instanceof ApiError ? err.message : 'No se pudo renombrar.');
        },
      },
    );
  };

  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          maxLength={60}
          aria-label={`Nombre de la categoría ${category.name}`}
          className="h-9 min-w-0 flex-1 rounded-lg border border-transparent px-2 text-sm font-medium outline-none hover:border-line focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15"
        />
        <span className="w-14 text-right text-xs text-ink-muted">
          {category.isActive ? 'Visible' : 'Oculta'}
        </span>
        <Switch
          checked={category.isActive}
          onCheckedChange={(isActive) => update.mutate({ id: category.id, body: { isActive } })}
          label={`Mostrar ${category.name} en el menú`}
        />
      </div>
      {error && <p className="px-2 text-xs font-medium text-accent-700">{error}</p>}
    </li>
  );
}
