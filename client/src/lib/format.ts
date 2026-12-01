// "$ 18.400": pesos sin decimales (los montos son enteros en toda la app).
const ars = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatARS = (amount: number) => ars.format(amount);

// Horarios siempre en hora de Argentina (igual que el dashboard del back).
const TZ = 'America/Argentina/Buenos_Aires';

// "21:34" (24 h; es-AR por defecto usa "9:34 p. m.")
const time = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: TZ,
});
export const formatTime = (iso: string) => time.format(new Date(iso));

// "lun 30 nov · 21:34"
const date = new Intl.DateTimeFormat('es-AR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: TZ,
});
export const formatDateTime = (iso: string) =>
  `${date.format(new Date(iso)).replace(',', '')} · ${formatTime(iso)}`;

// Tiempo transcurrido corto: "recién", "12 min", "2 h 5 min", "1 d 3 h".
export function formatElapsed(minutes: number) {
  if (minutes < 1) return 'recién';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}
