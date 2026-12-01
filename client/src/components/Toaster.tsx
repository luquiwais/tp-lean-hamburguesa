import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { cn } from 'cn';
import { useToasts } from '@/lib/toast';

// Pila de avisos abajo al centro (en mobile, arriba de la barra del carrito).
// role="status": los lectores de pantalla los anuncian sin robar el foco.
export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl px-4 py-3 text-sm shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4',
            t.tone === 'error' ? 'bg-accent-700 text-white' : 'bg-ink text-white',
          )}
        >
          {t.tone === 'error' ? (
            <AlertCircle className="size-5 shrink-0" aria-hidden />
          ) : (
            <CheckCircle2 className="size-5 shrink-0 text-brand-500" aria-hidden />
          )}
          <p className="flex-1 font-medium">{t.message}</p>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                t.action?.onClick();
                dismiss(t.id);
              }}
              className="shrink-0 rounded-full bg-white/15 px-3 py-1 font-semibold hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"
            >
              {t.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="grid size-7 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/15 hover:text-white"
            aria-label="Cerrar aviso"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
