import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bike, ShoppingBag, Store } from 'lucide-react';
import type { OrderItemInput, QuoteRequest } from '@burger/shared';
import { AppHeader } from '@/app/AppHeader';
import { ChoiceCards } from '@/components/ChoiceCards';
import { InputField, TextAreaField } from '@/components/InputField';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { formatARS } from '@/lib/format';
import { useSession } from '@/features/auth/session';
import { useCart } from '@/features/cart/store';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { useMenu } from '@/features/menu/queries';
import { orderQuery } from '@/features/orders/queries';
import { checkoutApi, useQuote } from './api';
import {
  emptyForm,
  FIELD_ORDER,
  fieldId,
  toOrderBody,
  validateCheckout,
  type CheckoutForm,
} from './form';
import { ConfirmButton, OrderSummary } from './OrderSummary';
import { PaymentSection } from './PaymentSection';

// Ruta /checkout (protegida con RequireAuth). Todo el pago es SIMULADO: el
// pedido se crea de verdad en la DB (lo ven la cocina y el dashboard del
// admin), pero no hay pasarela.
export function CheckoutPage() {
  const user = useSession((s) => s.user);
  const items = useCart((s) => s.items);
  const clearCart = useCart((s) => s.clear);
  const { lines, ready, hasInvalid } = useCartSummary();
  const store = useMenu().data?.store;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<CheckoutForm>(() =>
    emptyForm(user?.name ?? '', user?.phone ?? ''),
  );
  const [couponCode, setCouponCode] = useState<string>();
  const [showErrors, setShowErrors] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [declined, setDeclined] = useState<string | null>(null);
  // true al crear el pedido: el carrito se vacía en el mismo render en que se
  // navega, y no tiene que asomar "Tu carrito está vacío" en el medio.
  const [placed, setPlaced] = useState(false);

  const set = <K extends keyof CheckoutForm>(field: K, value: CheckoutForm[K]) =>
    setForm((f) => ({ ...f, [field]: value }));

  // Del carrito solo viajan ids, cantidades, selecciones y notas.
  const orderItems = useMemo<OrderItemInput[]>(
    () =>
      items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selections: i.selections,
        notes: i.notes || undefined,
      })),
    [items],
  );
  const quoteInput: QuoteRequest | null =
    ready && !hasInvalid && orderItems.length > 0
      ? { fulfillment: form.fulfillment, items: orderItems, couponCode }
      : null;
  const quote = useQuote(quoteInput);
  const q = quote.data;
  const quoteError =
    quote.error instanceof ApiError && quote.error.status === 400
      ? `${quote.error.message}. Revisalo en el carrito.`
      : quote.isError
        ? 'No pudimos calcular el total. Revisá tu conexión.'
        : null;

  const errors = validateCheckout(form, q?.total);
  const visibleErrors = showErrors ? errors : {};

  const mutation = useMutation({
    mutationFn: checkoutApi.createOrder,
    onSuccess: (order) => {
      queryClient.setQueryData(orderQuery(order.id).queryKey, order);
      setPlaced(true);
      navigate(`/pedidos/${order.id}`, { replace: true, state: { justPlaced: true } });
      clearCart();
    },
    onError: (err) => {
      if (!(err instanceof ApiError)) {
        setSubmitError('No pudimos conectarnos. Tu pedido no se envió: probá de nuevo.');
        return;
      }
      if (err.status === 402) {
        // Rechazo simulado: se borra el CVV, como haría cualquier pasarela.
        set('cvv', '');
        setDeclined(err.message);
        document.getElementById(fieldId('cardNumber'))?.focus();
        return;
      }
      if (err.status === 409) void quote.refetch(); // local cerrado o cupón agotado
      setSubmitError(err.message);
    },
  });

  const blocked = !q || !q.storeOpen || q.missingForMinimum > 0 || hasInvalid || quote.isError;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (mutation.isPending) return;
    setSubmitError(null);
    setDeclined(null);
    const first = FIELD_ORDER.find((f) => errors[f]);
    if (first) {
      setShowErrors(true);
      document.getElementById(fieldId(first))?.focus();
      return;
    }
    if (blocked || !q) return;
    // Solo se manda el cupón si el back lo aceptó en la cotización.
    mutation.mutate(toOrderBody(form, orderItems, q.coupon?.code));
  }

  if (!ready || placed) return <CheckoutSkeleton />;
  if (items.length === 0) return <EmptyCheckout />;

  const field = (name: keyof CheckoutForm) => ({
    id: fieldId(name),
    value: form[name] as string,
    error: visibleErrors[name],
    onChange: (e: { target: { value: string } }) => set(name, e.target.value),
  });

  // Numeración de las secciones: la de dirección solo existe en delivery.
  const offset = form.fulfillment === 'delivery' ? 1 : 0;
  return (
    <div className="min-h-dvh bg-bone pb-32 lg:pb-16">
      <AppHeader back={{ to: '/', label: 'Seguir comprando' }} />
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8 lg:pt-10">
        <form
          id="checkout-form"
          noValidate
          onSubmit={onSubmit}
          className="flex flex-col gap-4"
          aria-label="Datos del pedido"
        >
          <h1 className="mb-2 text-3xl font-bold sm:text-4xl">Finalizar pedido</h1>

          <Section step={1} title="¿Cómo lo querés?">
            <ChoiceCards
              name="fulfillment"
              label="Modalidad de entrega"
              value={form.fulfillment}
              onChange={(v) => set('fulfillment', v)}
              options={[
                {
                  value: 'delivery',
                  title: 'Delivery',
                  detail: store
                    ? `${store.etaMin}–${store.etaMax} min · Envío ${formatARS(store.deliveryFee)}`
                    : 'A tu casa',
                  Icon: Bike,
                },
                {
                  value: 'pickup',
                  title: 'Retiro en el local',
                  detail: 'Sin envío y sin mínimo',
                  Icon: Store,
                },
              ]}
            />
          </Section>

          {form.fulfillment === 'delivery' && (
            <Section step={2} title="¿Adónde lo llevamos?">
              <div className="grid grid-cols-6 gap-4">
                <InputField
                  {...field('street')}
                  wrapperClassName="col-span-6 sm:col-span-4"
                  label="Calle"
                  autoComplete="address-line1"
                  maxLength={120}
                />
                <InputField
                  {...field('number')}
                  wrapperClassName="col-span-3 sm:col-span-2"
                  label="Altura"
                  inputMode="numeric"
                  maxLength={10}
                />
                <InputField
                  {...field('apt')}
                  wrapperClassName="col-span-3 sm:col-span-2"
                  label="Piso / depto"
                  autoComplete="address-line2"
                  placeholder="Opcional"
                  maxLength={20}
                />
                <InputField
                  {...field('betweenStreets')}
                  wrapperClassName="col-span-6 sm:col-span-4"
                  label="Entre calles"
                  placeholder="Opcional"
                  maxLength={120}
                />
                <InputField
                  {...field('addressNotes')}
                  wrapperClassName="col-span-6"
                  label="Indicaciones para el repartidor"
                  placeholder="Timbre, portón, color de la casa... (opcional)"
                  maxLength={200}
                />
              </div>
            </Section>
          )}

          <Section step={2 + offset} title="Tus datos">
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField {...field('name')} label="Nombre" autoComplete="name" maxLength={80} />
              <InputField
                {...field('phone')}
                label="Teléfono"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="11 4444-5555"
                maxLength={20}
              />
            </div>
          </Section>

          <Section step={3 + offset} title="¿Cómo pagás?">
            <PaymentSection
              form={form}
              set={set}
              errors={visibleErrors}
              total={q?.total}
              declined={declined}
            />
          </Section>

          <Section step={4 + offset} title="¿Algo más?">
            <TextAreaField
              {...field('notes')}
              label="Aclaraciones para el local"
              placeholder="Opcional"
              rows={2}
              maxLength={300}
            />
          </Section>
        </form>

        <aside className="mt-4 lg:sticky lg:top-6 lg:mt-14">
          <OrderSummary
            lines={lines}
            quote={q}
            quoteError={quoteError}
            refreshing={quote.isPlaceholderData || (quote.isFetching && !q)}
            fulfillment={form.fulfillment}
            freeDeliveryThreshold={store?.freeDeliveryThreshold ?? null}
            couponInput={couponCode}
            onApplyCoupon={setCouponCode}
            onRemoveCoupon={() => setCouponCode(undefined)}
            onSwitchToPickup={() => set('fulfillment', 'pickup')}
            submitError={submitError}
            submitting={mutation.isPending}
            blocked={blocked}
          />
        </aside>
      </main>

      {/* Mobile: total y confirmar siempre a mano. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <ConfirmButton
          total={q?.total}
          submitting={mutation.isPending}
          disabled={blocked}
          className="w-full"
        />
      </div>
    </div>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  const id = `section-${step}`;
  return (
    <section
      aria-labelledby={id}
      className="rounded-card bg-white p-5 shadow-sm ring-1 ring-line sm:p-6"
    >
      <h2 id={id} className="mb-4 flex items-center gap-3 text-lg font-bold">
        <span className="grid size-7 place-items-center rounded-full bg-ink text-sm text-white tabular-nums">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="min-h-dvh bg-bone" aria-busy="true" aria-label="Cargando el checkout">
      <AppHeader back={{ to: '/', label: 'Seguir comprando' }} />
      <div className="mx-auto grid max-w-6xl gap-4 px-4 pt-10 sm:px-6 lg:grid-cols-[1fr_400px]">
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-card bg-white" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-card bg-white" />
      </div>
    </div>
  );
}

function EmptyCheckout() {
  return (
    <div className="min-h-dvh bg-bone">
      <AppHeader back={{ to: '/', label: 'Volver al menú' }} />
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-white">
          <ShoppingBag className="size-7 text-ink-muted" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold">Tu carrito está vacío</h1>
        <p className="text-ink-muted">Elegí algo del menú y volvé para confirmar.</p>
        <Button asChild className="rounded-full">
          <Link to="/">Ver el menú</Link>
        </Button>
      </div>
    </div>
  );
}
