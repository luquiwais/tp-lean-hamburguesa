import { useEffect, useState } from 'react';

export type Presence<T> = { item: T; state: 'initial' | 'enter' | 'stay' | 'exit' };

// Lista con animación de salida: un ítem que desaparece de `items` se sigue
// devolviendo como 'exit' durante `exitMs` (en su lugar anterior) para poder
// animarlo. 'initial' = estaba desde el primer render; 'enter' = llegó después.
// `items` tiene que ser estable (useMemo) para no recalcular en cada render.
export function usePresence<T extends { id: string }>(items: T[], exitMs = 320): Presence<T>[] {
  const [initialIds] = useState(() => new Set(items.map((i) => i.id)));
  const [prev, setPrev] = useState(items);
  const [exiting, setExiting] = useState<{ item: T; index: number }[]>([]);

  // Patrón "props previas": se ajusta el estado durante el render, sin efecto.
  if (prev !== items) {
    const ids = new Set(items.map((i) => i.id));
    const removed = prev
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !ids.has(item.id));
    setPrev(items);
    setExiting((list) => [...list.filter(({ item }) => !ids.has(item.id)), ...removed]);
  }

  useEffect(() => {
    if (exiting.length === 0) return;
    const t = setTimeout(() => setExiting([]), exitMs);
    return () => clearTimeout(t);
  }, [exiting, exitMs]);

  const merged: Presence<T>[] = items.map((item) => ({
    item,
    state: initialIds.has(item.id) ? 'initial' : 'enter',
  }));
  for (const { item, index } of exiting) {
    if (merged.some((m) => m.item.id === item.id)) continue;
    merged.splice(Math.min(index, merged.length), 0, { item, state: 'exit' });
  }
  return merged;
}
