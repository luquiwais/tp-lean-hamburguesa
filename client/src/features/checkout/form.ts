import {
  cvvLength,
  detectCardBrand,
  isExpiryValid,
  luhnCheck,
  onlyDigits,
  phoneSchema,
  type OrderItemInput,
} from '@burger/shared';
import { formatARS } from '@/lib/format';
import type { CreateOrderBody } from './api';
import { parseExpiry } from './cardFormat';

export type Fulfillment = 'delivery' | 'pickup';

export type CheckoutForm = {
  fulfillment: Fulfillment;
  name: string;
  phone: string;
  street: string;
  number: string;
  apt: string;
  betweenStreets: string;
  addressNotes: string;
  notes: string;
  payMethod: 'cash' | 'card';
  cashAmount: string;
  // Datos de la tarjeta: solo en memoria (estado del componente). Nunca se
  // persisten; el back guarda solo marca y últimos 4.
  cardNumber: string;
  holderName: string;
  expiry: string;
  cvv: string;
};

export type FormField = keyof CheckoutForm;
export type FormErrors = Partial<Record<FormField, string>>;

// Orden en pantalla: al fallar el submit se enfoca el primer campo con error.
export const FIELD_ORDER: FormField[] = [
  'street',
  'number',
  'name',
  'phone',
  'cardNumber',
  'holderName',
  'expiry',
  'cvv',
  'cashAmount',
];

export const fieldId = (field: FormField) => `co-${field}`;

export const emptyForm = (name = '', phone = ''): CheckoutForm => ({
  fulfillment: 'delivery',
  name,
  phone,
  street: '',
  number: '',
  apt: '',
  betweenStreets: '',
  addressNotes: '',
  notes: '',
  payMethod: 'card',
  cashAmount: '',
  cardNumber: '',
  holderName: '',
  expiry: '',
  cvv: '',
});

// Misma validación que el back (schemas y helpers de @burger/shared), con
// mensajes para la UI. El back vuelve a validar todo igual.
export function validateCheckout(f: CheckoutForm, total?: number): FormErrors {
  const e: FormErrors = {};
  if (!f.name.trim()) e.name = 'Ingresá tu nombre.';
  if (!phoneSchema.safeParse(f.phone).success) {
    e.phone = 'Ingresá un teléfono válido (ej. 11 4444-5555).';
  }
  if (f.fulfillment === 'delivery') {
    if (!f.street.trim()) e.street = 'Ingresá la calle.';
    if (!f.number.trim()) e.number = 'Ingresá la altura.';
  }

  if (f.payMethod === 'card') {
    const brand = detectCardBrand(f.cardNumber);
    if (!luhnCheck(f.cardNumber)) e.cardNumber = 'Revisá el número de tarjeta.';
    if (!f.holderName.trim()) e.holderName = 'Ingresá el nombre como figura en la tarjeta.';
    const exp = parseExpiry(f.expiry);
    if (!exp || !isExpiryValid(exp.month, exp.year)) {
      e.expiry = exp ? 'La tarjeta está vencida.' : 'Completá el vencimiento (MM/AA).';
    }
    const len = cvvLength(brand);
    if (onlyDigits(f.cvv).length !== len) e.cvv = `El código tiene ${len} dígitos.`;
  } else if (f.cashAmount) {
    const amount = Number(onlyDigits(f.cashAmount));
    if (!amount) e.cashAmount = 'Ingresá un monto válido.';
    else if (total !== undefined && amount < total) {
      e.cashAmount = `Tiene que cubrir el total (${formatARS(total)}).`;
    }
  }
  return e;
}

const optional = (value: string) => value.trim() || undefined;

// Arma el body de POST /orders. Precios no: el back los calcula.
export function toOrderBody(
  f: CheckoutForm,
  items: OrderItemInput[],
  couponCode: string | undefined,
): CreateOrderBody {
  const exp = parseExpiry(f.expiry);
  return {
    fulfillment: f.fulfillment,
    items,
    couponCode,
    contact: { name: f.name.trim(), phone: f.phone.trim() },
    address:
      f.fulfillment === 'delivery'
        ? {
            street: f.street.trim(),
            number: f.number.trim(),
            apt: optional(f.apt),
            betweenStreets: optional(f.betweenStreets),
            notes: optional(f.addressNotes),
          }
        : undefined,
    payment:
      f.payMethod === 'card'
        ? {
            method: 'card',
            cardNumber: f.cardNumber,
            holderName: f.holderName.trim(),
            expMonth: exp?.month ?? 0,
            expYear: exp?.year ?? 0,
            cvv: onlyDigits(f.cvv),
          }
        : {
            method: 'cash',
            cashAmount: f.cashAmount ? Number(onlyDigits(f.cashAmount)) : undefined,
          },
    notes: optional(f.notes),
  };
}

// "¿Con cuánto pagás?": el total justo y los billetes redondos de arriba.
export function cashSuggestions(total: number): number[] {
  const steps = [1000, 5000, 10_000, 20_000, 50_000];
  // El siguiente múltiplo de cada billete, estrictamente mayor al total.
  const rounded = steps.map((s) => (Math.floor(total / s) + 1) * s);
  return [total, ...new Set(rounded)].slice(0, 4);
}
