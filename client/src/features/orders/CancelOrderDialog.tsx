import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiError } from '@/lib/api';
import { useCancelOrder } from './queries';

// Cancelación con modal propio (nunca confirm() del navegador). El back
// valida de nuevo que esté en "Recibido" o "Confirmado" y que sea tuyo.
export function CancelOrderDialog({
  orderId,
  orderNumber,
}: {
  orderId: string;
  orderNumber: number;
}) {
  const [open, setOpen] = useState(false);
  const cancel = useCancelOrder(orderId);
  const error =
    cancel.error instanceof ApiError
      ? cancel.error.message
      : cancel.error
        ? 'No pudimos conectarnos. Probá de nuevo.'
        : null;

  return (
    <>
      <Button
        variant="ghost"
        className="h-11 rounded-full text-accent-700 hover:bg-accent-600/10 hover:text-accent-700"
        onClick={() => {
          cancel.reset();
          setOpen(true);
        }}
      >
        Cancelar pedido
      </Button>
      <Dialog open={open} onOpenChange={(o) => !cancel.isPending && setOpen(o)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogTitle className="font-display text-xl font-bold">
            ¿Cancelar el pedido #{orderNumber}?
          </DialogTitle>
          <DialogDescription className="text-base">
            Todavía no empezaron a prepararlo. Si lo cancelás, no se puede deshacer.
          </DialogDescription>
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-accent-600/10 px-4 py-3 text-sm font-medium text-accent-700"
            >
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              className="h-11 rounded-full"
              disabled={cancel.isPending}
              onClick={() => setOpen(false)}
            >
              No, seguir con el pedido
            </Button>
            <Button
              variant="destructive"
              className="h-11 rounded-full"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(undefined, { onSuccess: () => setOpen(false) })}
            >
              {cancel.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Sí, cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
