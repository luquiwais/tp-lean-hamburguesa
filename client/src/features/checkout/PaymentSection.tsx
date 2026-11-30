import { useState } from 'react';
import { Banknote, Check, CreditCard, FlaskConical } from 'lucide-react';
import { cn } from 'cn';
import { cvvLength, detectCardBrand, luhnCheck, onlyDigits, type CardBrand } from '@burger/shared';
import { ChoiceCards } from '@/components/ChoiceCards';
import { InputField } from '@/components/InputField';
import { formatARS } from '@/lib/format';
import { BRAND_LABEL, formatCardNumber, formatExpiry } from './cardFormat';
import { cashSuggestions, fieldId, type CheckoutForm, type FormErrors } from './form';

type Props = {
  form: CheckoutForm;
  set: <K extends keyof CheckoutForm>(field: K, value: CheckoutForm[K]) => void;
  errors: FormErrors;
  total?: number;
  /** Rechazo del pago simulado (402), para mostrarlo acá. */
  declined?: string | null;
};

export function PaymentSection({ form, set, errors, total, declined }: Props) {
  return (
    <div className="flex flex-col gap-5">
      <ChoiceCards
        name="payMethod"
        label="Medio de pago"
        value={form.payMethod}
        onChange={(v) => set('payMethod', v)}
        options={[
          {
            value: 'card',
            title: 'Tarjeta',
            detail: 'Débito o crédito',
            Icon: CreditCard,
          },
          { value: 'cash', title: 'Efectivo', detail: 'Pagás al recibir', Icon: Banknote },
        ]}
      />
      {form.payMethod === 'card' ? (
        <CardFields form={form} set={set} errors={errors} declined={declined} />
      ) : (
        <CashFields form={form} set={set} errors={errors} total={total} />
      )}
    </div>
  );
}

function CardFields({ form, set, errors, declined }: Omit<Props, 'total'>) {
  const [flipped, setFlipped] = useState(false);
  const brand = detectCardBrand(form.cardNumber);
  const cardOk = luhnCheck(form.cardNumber);

  const fillTestCard = () => {
    set('cardNumber', '4242 4242 4242 4242');
    set('holderName', form.name.trim().toUpperCase() || 'ANA GARCIA');
    set('expiry', '12/30');
    set('cvv', '123');
  };

  return (
    <div className="flex flex-col gap-5">
      <CardPreview
        number={form.cardNumber}
        holder={form.holderName}
        expiry={form.expiry}
        cvv={form.cvv}
        brand={brand}
        flipped={flipped}
      />

      {declined && (
        <p
          role="alert"
          className="rounded-xl bg-accent-600/10 px-4 py-3 text-sm font-medium text-accent-700"
        >
          {declined}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <InputField
          id={fieldId('cardNumber')}
          wrapperClassName="col-span-2"
          label="Número de tarjeta"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="0000 0000 0000 0000"
          value={form.cardNumber}
          onChange={(e) => set('cardNumber', formatCardNumber(e.target.value))}
          error={errors.cardNumber}
          className="font-mono tracking-wider"
          trailing={
            form.cardNumber && (
              <span className="flex items-center gap-1.5 pr-3 text-xs font-semibold text-ink-muted">
                {brand !== 'other' && BRAND_LABEL[brand]}
                {cardOk && <Check className="size-4 text-brand-600" aria-label="Número válido" />}
              </span>
            )
          }
        />
        <InputField
          id={fieldId('holderName')}
          wrapperClassName="col-span-2"
          label="Nombre del titular"
          autoComplete="cc-name"
          placeholder="Como figura en la tarjeta"
          maxLength={80}
          value={form.holderName}
          onChange={(e) => set('holderName', e.target.value.toUpperCase())}
          error={errors.holderName}
        />
        <InputField
          id={fieldId('expiry')}
          label="Vencimiento"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/AA"
          maxLength={5}
          value={form.expiry}
          onChange={(e) => set('expiry', formatExpiry(e.target.value, form.expiry))}
          error={errors.expiry}
        />
        <InputField
          id={fieldId('cvv')}
          label="Código de seguridad"
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={'0'.repeat(cvvLength(brand))}
          maxLength={cvvLength(brand)}
          value={form.cvv}
          onChange={(e) => set('cvv', onlyDigits(e.target.value))}
          onFocus={() => setFlipped(true)}
          onBlur={() => setFlipped(false)}
          error={errors.cvv}
        />
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-dashed border-line bg-bone/60 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-ink-muted">
          <FlaskConical className="mr-1 inline size-4 align-[-3px]" aria-hidden />
          Pago simulado, no se cobra nada. La terminada en <strong>0002</strong> se rechaza.
        </p>
        <button
          type="button"
          onClick={fillTestCard}
          className="shrink-0 self-start rounded-full bg-white px-3 py-1.5 font-semibold text-brand-700 ring-1 ring-line transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 sm:self-auto"
        >
          Usar tarjeta de prueba
        </button>
      </div>
    </div>
  );
}

const CARD_GRADIENT: Record<CardBrand, string> = {
  visa: 'from-brand-600 to-brand-700',
  mastercard: 'from-ink to-[#3b423e]',
  amex: 'from-accent-600 to-accent-700',
  other: 'from-ink-muted to-ink',
};

// "4242 42" -> "4242 42•• •••• ••••": lo tipeado sobre la máscara de la marca.
function maskedNumber(value: string, brand: CardBrand) {
  const digits = onlyDigits(value);
  const mask = brand === 'amex' ? '#### ###### #####' : '#### #### #### ####';
  let i = 0;
  return mask.replace(/#/g, () => digits[i++] ?? '•');
}

type PreviewProps = {
  number: string;
  holder: string;
  expiry: string;
  cvv: string;
  brand: CardBrand;
  flipped: boolean;
};

// Tarjeta en vivo: refleja lo que se tipea y se da vuelta al escribir el CVV.
// Es decorativa (aria-hidden): la info real está en los inputs.
function CardPreview({ number, holder, expiry, cvv, brand, flipped }: PreviewProps) {
  return (
    <div className="mx-auto w-full max-w-sm perspective-[1200px]" aria-hidden>
      <div
        className={cn(
          'relative aspect-[1.586/1] transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] transform-3d motion-reduce:transition-none',
          flipped && 'rotate-y-180',
        )}
      >
        {/* Frente */}
        <div
          className={cn(
            'absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl bg-linear-to-br p-5 text-white shadow-xl backface-hidden transition-colors duration-500',
            CARD_GRADIENT[brand],
          )}
        >
          <span className="absolute -top-16 -right-16 size-48 rounded-full bg-white/10" />
          <span className="absolute -bottom-20 -left-10 size-56 rounded-full bg-black/10" />
          <div className="relative flex items-start justify-between">
            <span className="h-8 w-11 rounded-md bg-linear-to-br from-[#f3d98b] to-[#c9a548] shadow-inner" />
            <span className="font-display text-base font-bold tracking-wide italic">
              {brand === 'other' ? '' : BRAND_LABEL[brand]}
            </span>
          </div>
          <p className="relative font-mono text-lg tracking-[0.12em] tabular-nums sm:text-xl">
            {maskedNumber(number, brand)}
          </p>
          <div className="relative flex items-end justify-between gap-4 text-xs uppercase">
            <div className="min-w-0">
              <p className="text-[10px] tracking-widest text-white/60">Titular</p>
              <p className="truncate font-semibold tracking-wide">
                {holder || 'Nombre y apellido'}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] tracking-widest text-white/60">Vence</p>
              <p className="font-mono font-semibold">{expiry || 'MM/AA'}</p>
            </div>
          </div>
        </div>

        {/* Dorso */}
        <div
          className={cn(
            'absolute inset-0 flex rotate-y-180 flex-col overflow-hidden rounded-2xl bg-linear-to-br pt-6 text-white shadow-xl backface-hidden',
            CARD_GRADIENT[brand],
          )}
        >
          <span className="h-11 bg-black/70" />
          <div className="mx-5 mt-5 flex items-center justify-end rounded-md bg-white/90 px-3 py-2 font-mono text-ink">
            {cvv ? '•'.repeat(cvv.length) : 'CVV'}
          </div>
          <p className="mx-5 mt-auto mb-4 text-[10px] text-white/70">
            Tarjeta de demostración · sin valor comercial
          </p>
        </div>
      </div>
    </div>
  );
}

function CashFields({ form, set, errors, total }: Omit<Props, 'declined'>) {
  const amount = Number(onlyDigits(form.cashAmount)) || 0;
  const change = total !== undefined && amount > total ? amount - total : 0;

  return (
    <div className="flex flex-col gap-3">
      <InputField
        id={fieldId('cashAmount')}
        label="¿Con cuánto pagás? (opcional)"
        inputMode="numeric"
        placeholder="Así el repartidor lleva el vuelto"
        value={amount ? `$ ${amount.toLocaleString('es-AR')}` : ''}
        onChange={(e) => set('cashAmount', onlyDigits(e.target.value).slice(0, 8))}
        error={errors.cashAmount}
      />
      {total !== undefined && (
        <div className="flex flex-wrap gap-2">
          {cashSuggestions(total).map((value, i) => (
            <button
              key={value}
              type="button"
              onClick={() => set('cashAmount', String(value))}
              aria-pressed={amount === value}
              className={cn(
                'h-9 rounded-full px-4 text-sm font-semibold tabular-nums ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-brand-600',
                amount === value
                  ? 'bg-ink text-white ring-ink'
                  : 'bg-white text-ink ring-line hover:bg-bone',
              )}
            >
              {i === 0 ? `Justo · ${formatARS(value)}` : formatARS(value)}
            </button>
          ))}
        </div>
      )}
      {change > 0 && (
        <p className="text-sm">
          Tu vuelto: <strong className="tabular-nums">{formatARS(change)}</strong>
        </p>
      )}
    </div>
  );
}
