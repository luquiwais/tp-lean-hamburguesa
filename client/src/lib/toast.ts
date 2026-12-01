import { create } from 'zustand';

// Avisos breves ("Agregaste Clásica", "Precio guardado"): feedback de cada
// acción sin bloquear la pantalla. Se muestran en <Toaster /> (main.tsx).
export type Toast = {
  id: number;
  message: string;
  tone: 'success' | 'error';
  action?: { label: string; onClick: () => void };
};

type ToastState = { toasts: Toast[]; dismiss: (id: number) => void };

export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

let nextId = 1;

export function toast(
  message: string,
  options: { tone?: Toast['tone']; action?: Toast['action']; duration?: number } = {},
) {
  const id = nextId++;
  const item: Toast = { id, message, tone: options.tone ?? 'success', action: options.action };
  // Máximo 3 a la vez: el más viejo se va.
  useToasts.setState((s) => ({ toasts: [...s.toasts.slice(-2), item] }));
  setTimeout(() => useToasts.getState().dismiss(id), options.duration ?? 3500);
  return id;
}

export const toastError = (message: string) => toast(message, { tone: 'error', duration: 5000 });
