import { describe, expect, it } from 'vitest';
import { formatARS, formatDateTime, formatTime } from './format';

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
