import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { Check, Eye, EyeOff, Hamburger, Loader2, X } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { cn } from 'cn';
import { loginSchema, registerSchema } from '@burger/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiError } from '@/lib/api';
import { RESPONSIVE_DIALOG } from '@/lib/overlay';
import { useCloseOverlay } from '@/lib/useCloseOverlay';
import { login, register, safeReturnPath } from './api';
import { useSession } from './session';

type Mode = 'login' | 'register';
type Field = 'name' | 'email' | 'password' | 'phone';
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>> & { form?: string; emailTaken?: boolean };

const COPY: Record<Mode, { title: string; subtitle: string; cta: string }> = {
  login: {
    title: 'Hola de nuevo',
    subtitle: 'Ingresá con tu email y tu contraseña.',
    cta: 'Ingresar',
  },
  register: {
    title: 'Creá tu cuenta',
    subtitle: 'Es un minuto y después pedís en dos toques.',
    cta: 'Crear cuenta',
  },
};

// Mensajes propios (con tildes y voseo). El back valida lo mismo con los
// schemas de @burger/shared; acá solo se adelanta el error.
const FIELD_MESSAGES: Record<Mode, Record<Field, string>> = {
  login: {
    name: '',
    email: 'Ingresá un email válido.',
    password: 'Ingresá tu contraseña.',
    phone: '',
  },
  register: {
    name: 'Ingresá tu nombre.',
    email: 'Ingresá un email válido.',
    password: 'Usá entre 8 y 72 caracteres.',
    phone: 'Revisá el teléfono: solo números, espacios, guiones o paréntesis.',
  },
};

const FIELDS: Field[] = ['name', 'email', 'password', 'phone'];

// Ruta /ingresar (modal encima del menú). ?modo=registro abre "Crear cuenta"
// y ?volver=/checkout vuelve ahí después de entrar.
export function AuthDialog() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const close = useCloseOverlay();
  const status = useSession((s) => s.status);
  // Evita que el redirect de "ya tenés sesión" le gane al de después del submit.
  const [submitted, setSubmitted] = useState(false);
  const [values, setValues] = useState<Values>({ name: '', email: '', password: '', phone: '' });

  const mode: Mode = params.get('modo') === 'registro' ? 'register' : 'login';
  const back = safeReturnPath(params.get('volver'));

  if (status === 'authenticated' && !submitted) return <Navigate to={back ?? '/'} replace />;

  const setMode = (next: Mode) =>
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (next === 'register') p.set('modo', 'registro');
        else p.delete('modo');
        return p;
      },
      { replace: true },
    );

  const onDone = () => (back ? navigate(back, { replace: true }) : close());
  const copy = COPY[mode];
  const subtitle = back?.startsWith('/checkout')
    ? 'Para confirmar tu pedido. Tu carrito queda guardado.'
    : copy.subtitle;

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent showCloseButton={false} className={cn(RESPONSIVE_DIALOG, 'sm:max-w-md')}>
        <div className="relative overflow-hidden bg-brand-600 px-6 pt-7 pb-14 text-white">
          {/* Formas de fondo, decorativas. */}
          <span
            aria-hidden
            className="absolute -top-20 -right-12 size-52 rounded-full bg-white/10"
          />
          <span
            aria-hidden
            className="absolute -bottom-24 -left-16 size-60 rounded-full bg-brand-500/50"
          />
          <span className="relative grid size-11 place-items-center rounded-full bg-white text-brand-600 shadow-md">
            <Hamburger className="size-5" aria-hidden />
          </span>
          <DialogTitle className="relative mt-4 font-display text-3xl font-bold">
            {copy.title}
          </DialogTitle>
          <DialogDescription className="relative mt-1 text-white/85">{subtitle}</DialogDescription>
          <DialogClose className="absolute top-3 right-3 grid size-10 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">
            <X className="size-5" aria-hidden />
            <span className="sr-only">Cerrar</span>
          </DialogClose>
        </div>

        <Tabs.Root
          value={mode}
          onValueChange={(v) => setMode(v as Mode)}
          className="relative -mt-8 flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-2xl bg-white px-6 pt-6 pb-6"
        >
          <Tabs.List
            aria-label="Ingresar o crear cuenta"
            className="relative grid shrink-0 grid-cols-2 rounded-full bg-bone p-1"
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-out motion-reduce:transition-none',
                mode === 'register' && 'translate-x-full',
              )}
            />
            {(['login', 'register'] as const).map((m) => (
              <Tabs.Trigger
                key={m}
                value={m}
                className="relative z-10 h-10 rounded-full text-sm font-semibold text-ink-muted transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 data-[state=active]:text-ink"
              >
                {m === 'login' ? 'Ingresar' : 'Crear cuenta'}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          {(['login', 'register'] as const).map((m) => (
            <Tabs.Content key={m} value={m} className="pt-5 outline-none">
              <AuthForm
                mode={m}
                values={values}
                setValues={setValues}
                onSubmitStart={() => setSubmitted(true)}
                onSubmitFail={() => setSubmitted(false)}
                onDone={onDone}
                onSwitch={setMode}
              />
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </DialogContent>
    </Dialog>
  );
}

type FormProps = {
  mode: Mode;
  values: Values;
  setValues: (fn: (v: Values) => Values) => void;
  onSubmitStart: () => void;
  onSubmitFail: () => void;
  onDone: () => void;
  onSwitch: (mode: Mode) => void;
};

function AuthForm({
  mode,
  values,
  setValues,
  onSubmitStart,
  onSubmitFail,
  onDone,
  onSwitch,
}: FormProps) {
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === 'register';

  const bind = (field: Field) => ({
    id: `auth-${field}`,
    value: values[field],
    error: errors[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setValues((v) => ({ ...v, [field]: value }));
      // Al corregir un campo se limpia su error.
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    },
  });

  function showClientErrors(issues: { path: PropertyKey[] }[]) {
    const next: Errors = {};
    for (const issue of issues) {
      const field = issue.path[0] as Field;
      if (FIELDS.includes(field)) next[field] ??= FIELD_MESSAGES[mode][field];
    }
    setErrors(next);
    const first = FIELDS.find((f) => next[f]);
    if (first) document.getElementById(`auth-${first}`)?.focus();
  }

  async function run(action: () => Promise<void>) {
    setErrors({});
    setPending(true);
    onSubmitStart();
    try {
      await action();
      onDone();
    } catch (err) {
      onSubmitFail();
      setErrors(serverErrors(mode, err));
      setPending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (isRegister) {
      const parsed = registerSchema.safeParse({
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone.trim() || undefined,
      });
      if (!parsed.success) return showClientErrors(parsed.error.issues);
      void run(() => register(parsed.data));
    } else {
      const parsed = loginSchema.safeParse({ email: values.email, password: values.password });
      if (!parsed.success) return showClientErrors(parsed.error.issues);
      void run(() => login(parsed.data));
    }
  }

  const passwordToggle = (
    <button
      type="button"
      onClick={() => setShowPassword((s) => !s)}
      className="grid size-10 place-items-center rounded-full text-ink-muted transition-colors hover:bg-bone hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
      aria-pressed={showPassword}
    >
      {showPassword ? (
        <EyeOff className="size-5" aria-hidden />
      ) : (
        <Eye className="size-5" aria-hidden />
      )}
    </button>
  );

  const longEnough = values.password.length >= 8;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {errors.form && (
        <p
          role="alert"
          className="rounded-xl bg-accent-600/10 px-4 py-3 text-sm font-medium text-accent-700"
        >
          {errors.form}
        </p>
      )}

      {isRegister && (
        <InputField label="Nombre" autoComplete="name" maxLength={80} {...bind('name')} />
      )}

      <InputField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        {...bind('email')}
        hint={
          errors.emailTaken ? (
            <button
              type="button"
              onClick={() => onSwitch('login')}
              className="font-semibold text-brand-700 underline-offset-4 hover:underline"
            >
              ¿Es tuya? Ingresá con esa cuenta
            </button>
          ) : undefined
        }
      />

      <InputField
        label="Contraseña"
        type={showPassword ? 'text' : 'password'}
        autoComplete={isRegister ? 'new-password' : 'current-password'}
        maxLength={72}
        trailing={passwordToggle}
        {...bind('password')}
        hint={
          isRegister ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 transition-colors',
                longEnough && 'text-brand-700',
              )}
            >
              <Check className={cn('size-4', !longEnough && 'opacity-30')} aria-hidden />8
              caracteres o más
            </span>
          ) : undefined
        }
      />

      {isRegister && (
        <InputField
          label="Teléfono (opcional)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={20}
          placeholder="11 4444-5555"
          hint="Para avisarte si hay algún problema con tu pedido."
          {...bind('phone')}
        />
      )}

      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="mt-1 h-12 rounded-full text-base"
      >
        {pending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {pending ? (isRegister ? 'Creando tu cuenta...' : 'Ingresando...') : COPY[mode].cta}
      </Button>

      <p className="text-center text-sm text-ink-muted">
        {isRegister ? '¿Ya tenés cuenta?' : '¿Primera vez por acá?'}{' '}
        <button
          type="button"
          onClick={() => onSwitch(isRegister ? 'login' : 'register')}
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          {isRegister ? 'Ingresá' : 'Creá tu cuenta'}
        </button>
      </p>
    </form>
  );
}

function serverErrors(mode: Mode, err: unknown): Errors {
  if (!(err instanceof ApiError)) {
    return { form: 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.' };
  }
  switch (err.status) {
    case 400: {
      const next: Errors = {};
      for (const field of FIELDS) {
        if (err.fieldErrors[field]?.length) next[field] = FIELD_MESSAGES[mode][field];
      }
      return Object.keys(next).length > 0 ? next : { form: 'Revisá los datos e intentá de nuevo.' };
    }
    case 401:
      return { form: 'Email o contraseña incorrectos.' };
    case 409:
      return { email: 'Ya hay una cuenta con este email.', emailTaken: true };
    case 429:
      return { form: 'Hiciste muchos intentos seguidos. Esperá unos minutos y probá de nuevo.' };
    default:
      return { form: 'Algo falló de nuestro lado. Probá de nuevo en un momento.' };
  }
}

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Botón dentro del input, a la derecha (ej. mostrar contraseña). */
  trailing?: ReactNode;
};

function InputField({ id, label, error, hint, trailing, className, ...input }: InputFieldProps) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'h-12 w-full rounded-xl border border-line bg-white px-4 text-base transition-shadow outline-none placeholder:text-ink-muted/60 focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-600/15 aria-invalid:border-accent-600 aria-invalid:focus-visible:ring-accent-600/15',
            trailing && 'pr-12',
            className,
          )}
          {...input}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-accent-700">
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="text-sm text-ink-muted">
          {hint}
        </div>
      )}
    </div>
  );
}
