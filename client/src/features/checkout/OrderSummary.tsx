import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, Gift, Loader2, Lock, Tag, X } from 'lucide-react';
import { cn } from 'cn';
import type { QuoteResponse } from '@burger/shared';
import { Button } from '@/components/ui/button';
import { formatARS } from '@/lib/format';
import type { useCartSummary } from '@/features/cart/useCartSummary';
import type { Fulfillment } from './form';

type Line = ReturnType<typeof useCartSummary>['lines'][number];

type Props = {
  lines: Line[];
  quote?: QuoteResponse;
  quoteError?: string | null;
  /** Recotizando con datos viejos en pantalla. */
  refreshing: boolean;
  fulfillment: Fulfillment;
  freeDeliveryThreshold: number | null;
  couponInput: string | undefined;
  onApplyCoupon: (code: string) => void;
  onRemoveCoupon: () => void;
  onSwitchToPickup: () => void;
  submitError: string | null;
  submitting: boolean;
  blocked: boolean;
};

export function OrderSummary(props: Props) {
  const { lines, quote, refreshing, fulfillment, submitting, blocked } = props;

  return (
    <section
      aria-labelledby="summary-title"
      className="flex flex-col gap-5 rounded-card bg-white p-5 shadow-sm ring-1 ring-line sm:p-6"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="summary-title" className="text-xl font-bold">
          Tu pedido
        </h2>
        <Link
          to="/carrito"
          className="text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          Editar
        </Link>
      </div>

      <ul className="flex flex-col gap-3">
        {lines.map((line, i) => (
          <li key={line.item.id} className="flex gap-3 text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-bone text-xs font-bold tabular-nums">
              {line.item.quantity}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{line.product?.name}</span>
              {line.summary && <span className="block text-ink-muted">{line.summary}</span>}
              {line.item.notes && (
                <span className="block text-ink-muted italic">“{line.item.notes}”</span>
              )}
            </span>
            <span className="font-semibold tabular-nums">
              {formatARS(quote?.lines[i]?.itemTotal ?? line.total)}
            </span>
          </li>
        ))}
      </ul>

      {fulfillment === 'delivery' && quote && (
        <FreeDeliveryBar
          subtotal={quote.subtotal}
          threshold={props.freeDeliveryThreshold}
          missing={quote.missingForFreeDelivery}
        />
      )}

      <CouponForm
        applied={quote?.coupon ?? null}
        pendingCode={props.couponInput}
        error={quote?.couponError ?? null}
        refreshing={refreshing}
        onApply={props.onApplyCoupon}
        onRemove={props.onRemoveCoupon}
      />

      <dl
        className={cn(
          'flex flex-col gap-2 border-t border-line pt-4 text-sm transition-opacity',
          refreshing && 'opacity-60',
        )}
        aria-busy={refreshing || undefined}
      >
        {quote ? (
          <>
            <Row label="Subtotal" value={formatARS(quote.subtotal)} />
            {fulfillment === 'delivery' && (
              <Row
                label="Envío"
                value={
                  quote.deliveryFee === 0 ? (
                    <span className="font-semibold text-brand-700">Gratis</span>
                  ) : (
                    formatARS(quote.deliveryFee)
                  )
                }
              />
            )}
            {quote.discount > 0 && (
              <Row
                label={`Cupón ${quote.coupon?.code ?? ''}`}
                value={<span className="text-brand-700">− {formatARS(quote.discount)}</span>}
              />
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
              <dt className="text-base font-semibold">Total</dt>
              <dd className="font-display text-2xl font-bold tabular-nums">
                {formatARS(quote.total)}
              </dd>
            </div>
          </>
        ) : props.quoteError ? null : (
          <div className="flex flex-col gap-2" aria-label="Calculando el total">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-5 animate-pulse rounded bg-bone" />
            ))}
          </div>
        )}
      </dl>

      {props.quoteError && <Warning>{props.quoteError}</Warning>}
      {quote && !quote.storeOpen && (
        <Warning>
          El local está cerrado ahora. Podés dejar todo listo, pero vas a poder confirmar cuando
          abra.
        </Warning>
      )}
      {quote && quote.missingForMinimum > 0 && (
        <Warning>
          Te faltan <strong>{formatARS(quote.missingForMinimum)}</strong> para el mínimo de
          delivery.{' '}
          <button
            type="button"
            onClick={props.onSwitchToPickup}
            className="font-semibold underline underline-offset-4"
          >
            Pasar a retiro
          </button>{' '}
          o{' '}
          <Link to="/" className="font-semibold underline underline-offset-4">
            sumá algo más
          </Link>
          .
        </Warning>
      )}
      {props.submitError && (
        <p
          role="alert"
          className="rounded-xl bg-accent-600/10 px-4 py-3 text-sm font-medium text-accent-700"
        >
          {props.submitError}
        </p>
      )}

      {/* En mobile el botón va en la barra fija de abajo (CheckoutPage). */}
      <div className="hidden flex-col gap-2 lg:flex">
        <ConfirmButton total={quote?.total} submitting={submitting} disabled={blocked} />
        <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
          <Lock className="size-3.5" aria-hidden />
          Compra simulada para el TP: no se cobra nada.
        </p>
      </div>
    </section>
  );
}

export function ConfirmButton({
  total,
  submitting,
  disabled,
  className,
}: {
  total?: number;
  submitting: boolean;
  disabled: boolean;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      form="checkout-form"
      size="lg"
      disabled={disabled || submitting}
      className={cn('h-13 rounded-full text-base', className)}
    >
      {submitting ? (
        <>
          <Loader2 className="size-5 animate-spin" aria-hidden />
          Confirmando...
        </>
      ) : (
        <>Confirmar pedido{total !== undefined && ` · ${formatARS(total)}`}</>
      )}
    </Button>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2 rounded-xl bg-[#fdf3e3] px-4 py-3 text-sm text-[#7a4b0c]">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}

// "Te faltan $X para el envío gratis", con barra de progreso animada.
function FreeDeliveryBar({
  subtotal,
  threshold,
  missing,
}: {
  subtotal: number;
  threshold: number | null;
  missing: number | null;
}) {
  if (threshold === null) return null;
  const reached = missing === null;
  const progress = Math.min(100, Math.round((subtotal / threshold) * 100));
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-brand-50 p-3">
      <p className="flex items-center gap-2 text-sm">
        <Gift className="size-4 text-brand-700" aria-hidden />
        {reached ? (
          <span className="font-semibold text-brand-700">¡Tenés envío gratis!</span>
        ) : (
          <span>
            Te faltan <strong className="tabular-nums">{formatARS(missing)}</strong> para el envío
            gratis
          </span>
        )}
      </p>
      <div
        className="h-2 overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-label="Progreso hacia el envío gratis"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

const COUPON_RE = /^[A-Z0-9]{3,20}$/;

function CouponForm({
  applied,
  pendingCode,
  error,
  refreshing,
  onApply,
  onRemove,
}: {
  applied: { code: string; discount: number } | null;
  pendingCode: string | undefined;
  error: string | null;
  refreshing: boolean;
  onApply: (code: string) => void;
  onRemove: () => void;
}) {
  const [value, setValue] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-600/30 bg-brand-50 px-4 py-3 text-sm">
        <span className="flex items-center gap-2">
          <Tag className="size-4 text-brand-700" aria-hidden />
          <span>
            <strong>{applied.code}</strong> aplicado: ahorrás{' '}
            <strong className="tabular-nums">{formatARS(applied.discount)}</strong>
          </span>
        </span>
        <button
          type="button"
          onClick={() => {
            onRemove();
            setValue('');
          }}
          className="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
          aria-label={`Quitar el cupón ${applied.code}`}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const code = value.trim().toUpperCase();
    if (!COUPON_RE.test(code)) {
      setLocalError('El código tiene de 3 a 20 letras o números.');
      return;
    }
    setLocalError(null);
    onApply(code);
  }

  const shownError = localError ?? (pendingCode && !refreshing ? error : null);
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-1.5">
      <label htmlFor="coupon" className="text-sm font-semibold">
        ¿Tenés un cupón?
      </label>
      <div className="flex gap-2">
        <input
          id="coupon"
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          maxLength={20}
          autoCapitalize="characters"
          placeholder="CÓDIGO"
          aria-invalid={shownError ? true : undefined}
          aria-describedby={shownError ? 'coupon-error' : undefined}
          className="h-11 min-w-0 flex-1 rounded-xl border border-line px-4 font-mono text-sm tracking-wider uppercase outline-none focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15 aria-invalid:border-accent-600"
        />
        <Button
          type="submit"
          variant="outline"
          className="h-11 rounded-xl px-4"
          disabled={!value.trim() || (refreshing && pendingCode !== undefined)}
        >
          Aplicar
        </Button>
      </div>
      {shownError && (
        <p id="coupon-error" className="text-sm font-medium text-accent-700">
          {shownError}
        </p>
      )}
    </form>
  );
}
