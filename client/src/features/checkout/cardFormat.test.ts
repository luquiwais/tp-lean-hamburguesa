import { describe, expect, it } from 'vitest';
import { formatCardNumber, formatExpiry, parseExpiry } from './cardFormat';

describe('formatCardNumber', () => {
  it('agrupa de a 4 y corta en 16 digitos', () => {
    expect(formatCardNumber('4242424242424242999')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('5555 55')).toBe('5555 55');
  });

  it('Amex va en 4-6-5 y corta en 15', () => {
    expect(formatCardNumber('378282246310005999')).toBe('3782 822463 10005');
  });

  it('ignora lo que no son digitos', () => {
    expect(formatCardNumber('4242-abc-4242')).toBe('4242 4242');
  });
});

describe('formatExpiry', () => {
  it('agrega la barra al completar el mes', () => {
    expect(formatExpiry('12', '1')).toBe('12/');
    expect(formatExpiry('1230')).toBe('12/30');
  });

  it('completa con 0 los meses de un digito', () => {
    expect(formatExpiry('4')).toBe('04/');
  });

  it('deja borrar la barra', () => {
    expect(formatExpiry('12', '12/')).toBe('12');
  });
});

describe('parseExpiry', () => {
  it('lee MM/AA', () => {
    expect(parseExpiry('07/29')).toEqual({ month: 7, year: 29 });
  });

  it('rechaza incompletos', () => {
    expect(parseExpiry('07/2')).toBeNull();
    expect(parseExpiry('')).toBeNull();
  });
});
