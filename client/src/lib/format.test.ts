import { describe, expect, it } from 'vitest';
import { formatARS, formatDateTime, formatElapsed, formatTime } from './format';

describe('format', () => {
  it('pesos sin decimales', () => {
    expect(formatARS(18_160).replace(/\s/g, ' ')).toBe('$ 18.160');
  });

  it('hora de Argentina en 24 h', () => {
    // 15:09 UTC = 12:09 en Argentina (UTC-3)
    expect(formatTime('2026-11-30T15:09:31Z')).toBe('12:09');
    expect(formatTime('2026-11-30T23:30:00Z')).toBe('20:30');
  });

  it('fecha corta con hora', () => {
    expect(formatDateTime('2026-11-30T15:09:31Z')).toBe('lun 30 nov · 12:09');
  });
});

describe('formatElapsed', () => {
  it('minutos, horas y días', () => {
    expect(formatElapsed(0)).toBe('recién');
    expect(formatElapsed(12)).toBe('12 min');
    expect(formatElapsed(125)).toBe('2 h 5 min');
    expect(formatElapsed(1187)).toBe('19 h 47 min');
    expect(formatElapsed(1620)).toBe('1 d 3 h');
  });
});
