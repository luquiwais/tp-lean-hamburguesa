import { Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import { useSettings, useUpdateSettings } from './api';

// Si el local está cerrado, que se note: los clientes no pueden pedir.
export function StoreClosedBanner() {
  const { data } = useSettings();
  const update = useUpdateSettings();
  if (!data || data.isOpen) return null;
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-card bg-ink p-4 text-white sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <p className="flex items-start gap-3">
        <Store className="mt-0.5 size-5 shrink-0 text-accent-500" aria-hidden />
        <span>
          <strong className="block">El local está cerrado</strong>
          <span className="text-sm text-white/75">
            Los clientes ven el menú pero no pueden confirmar pedidos.
          </span>
        </span>
      </p>
      <Button
        className="h-10 shrink-0 rounded-full bg-white text-ink hover:bg-white/90"
        disabled={update.isPending}
        onClick={() =>
          update.mutate({ isOpen: true }, { onSuccess: () => toast('Abriste el local') })
        }
      >
        Abrir local
      </Button>
    </div>
  );
}
