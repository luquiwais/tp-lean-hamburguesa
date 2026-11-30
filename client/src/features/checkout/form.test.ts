import { describe, expect, it } from 'vitest';
import { cashSuggestions, emptyForm, toOrderBody, validateCheckout } from './form';

const validCard = {
  ...emptyForm('Ana', '11 4444-5555'),
  street: 'Corrientes',
  number: '1234',
  cardNumber: '4242 4242 4242 4242',
  holderName: 'ANA',
  expiry: '12/39',
  cvv: '123',
};

describe('validateCheckout', () => {
  it('un formulario completo no tiene errores', () => {
    expect(validateCheckout(validCard)).toEqual({});
  });

  it('pide calle y altura solo en delivery', () => {
    const f = { ...validCard, street: '', number: '' };
    expect(validateCheckout(f)).toMatchObject({ street: expect.any(String) });
    expect(validateCheckout({ ...f, fulfillment: 'pickup' })).toEqual({});
  });

  it('valida la tarjeta con los mismos helpers que el back', () => {
    const errors = validateCheckout({
      ...validCard,
      cardNumber: '4242 4242 4242 4241', // Luhn mal
      expiry: '01/20', // vencida
      cvv: '12',
    });
    expect(Object.keys(errors).sort()).toEqual(['cardNumber', 'cvv', 'expiry']);
  });

  it('Amex pide CVV de 4', () => {
    const amex = { ...validCard, cardNumber: '3782 822463 10005', cvv: '123' };
    expect(validateCheckout(amex).cvv).toMatch(/4 dígitos/);
  });

  it('el efectivo tiene que cubrir el total', () => {
    const cash = { ...validCard, payMethod: 'cash' as const, cashAmount: '10000' };
    expect(validateCheckout(cash, 12_000).cashAmount).toBeDefined();
    expect(validateCheckout({ ...cash, cashAmount: '' }, 12_000)).toEqual({});
  });
});

describe('toOrderBody', () => {
  it('no manda precios y en retiro no manda direccion', () => {
    const body = toOrderBody({ ...validCard, fulfillment: 'pickup' }, [], undefined);
    expect(body.address).toBeUndefined();
    expect(JSON.stringify(body)).not.toMatch(/price|total/i);
    expect(body.payment).toMatchObject({ method: 'card', expMonth: 12, expYear: 39 });
  });
});

describe('cashSuggestions', () => {
  it('ofrece el justo y billetes redondos por encima', () => {
    expect(cashSuggestions(17_400)).toEqual([17_400, 18_000, 20_000, 50_000]);
    expect(cashSuggestions(20_000)).toEqual([20_000, 21_000, 25_000, 30_000]);
  });
});
