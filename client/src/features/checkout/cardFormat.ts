import { detectCardBrand, onlyDigits, type CardBrand } from '@burger/shared';

// Formato en vivo de la tarjeta simulada. La validación (Luhn, vencimiento,
// CVV) usa los helpers de @burger/shared, los mismos que el back.

export const maxCardDigits = (brand: CardBrand) =>
  brand === 'amex' ? 15 : brand === 'other' ? 19 : 16;

// "4242424242424242" -> "4242 4242 4242 4242"; Amex: "3782 822463 10005".
export function formatCardNumber(value: string): string {
  const digits = onlyDigits(value);
  const brand = detectCardBrand(digits);
  const d = digits.slice(0, maxCardDigits(brand));
  if (brand === 'amex') {
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  }
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
}

// Vencimiento MM/AA mientras se tipea. `prev` sirve para no volver a poner
// la barra cuando el usuario la está borrando.
export function formatExpiry(value: string, prev = ''): string {
  let digits = onlyDigits(value).slice(0, 4);
  // "4" -> "04": ningún mes empieza con un dígito mayor a 1.
  if (digits.length === 1 && Number(digits) > 1) digits = `0${digits}`;
  if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  const deleting = value.length < prev.length;
  return digits.length === 2 && !deleting ? `${digits}/` : digits;
}

export function parseExpiry(value: string): { month: number; year: number } | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return null;
  return { month: Number(match[1]), year: Number(match[2]) };
}

export const BRAND_LABEL: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  other: 'Tarjeta',
};
