import type { CSSProperties, ReactNode } from 'react';
import { C, INK, STROKE } from './palette';
import type { DipKind, DrinkKind } from './recipes';

// Ilustraciones del resto del menú. Con `burst` (personalizador) las partes
// "explotan": la tapa sale volando, el líquido salpica, las papas saltan.
// El transform final va en el style y la animación solo recorre el camino
// desde la posición de reposo: con prefers-reduced-motion se ve directo el
// estado final.

const stroke = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: 'round' as const };

function Part({
  burst,
  to,
  delay = 0,
  className = 'illo-burst',
  children,
}: {
  burst: boolean;
  to: string;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  if (!burst) return <g>{children}</g>;
  return (
    <g
      className={`illo-part ${className}`}
      style={{ transform: to, '--d': `${delay}ms` } as CSSProperties}
    >
      {children}
    </g>
  );
}

const LIQUID: Record<DrinkKind, string> = {
  cola: C.cola,
  lemonLime: C.lemonLime,
  orange: C.orange,
  water: C.water,
  lemonade: C.lemonade,
};

function Droplets({
  burst,
  color,
  cx,
  cy,
}: {
  burst: boolean;
  color: string;
  cx: number;
  cy: number;
}) {
  if (!burst) return null;
  const drops: [number, number, number][] = [
    [-22, -30, 3.2],
    [-8, -44, 2.4],
    [10, -38, 3],
    [24, -26, 2.2],
    [2, -56, 1.8],
  ];
  return (
    <>
      {drops.map(([tx, ty, r], i) => (
        <g
          key={i}
          className="illo-part illo-splash"
          style={
            {
              transform: `translate(${tx}px, ${ty}px)`,
              '--d': `${160 + i * 40}ms`,
            } as CSSProperties
          }
        >
          <circle cx={cx} cy={cy} r={r} fill={color} stroke={INK} strokeWidth={0.9} />
        </g>
      ))}
    </>
  );
}

// Vaso de gaseosa (64 x 118).
export function DrinkCup({ drink, burst = false }: { drink: DrinkKind; burst?: boolean }) {
  if (drink === 'water') return <WaterBottle burst={burst} />;
  if (drink === 'lemonade') return <Lemonade burst={burst} />;
  const liquid = LIQUID[drink];
  return (
    <g>
      {/* El vaso se inclina apenas: se sigue leyendo "un vaso". */}
      <Part burst={burst} to="rotate(-4deg)">
        <path
          d="M6 34 L58 34 L52 116 Q52 118 50 118 L14 118 Q12 118 12 116 Z"
          fill={C.paper}
          {...stroke}
        />
        <path d="M8.2 58 L55.8 58 L54.3 78 L9.7 78 Z" fill={C.accent} />
        <path d="M22 66 h20" stroke={C.paper} strokeWidth={2} strokeLinecap="round" />
        {burst && <ellipse cx={32} cy={35} rx={25} ry={4} fill={liquid} {...stroke} />}
      </Part>
      <Droplets burst={burst} color={liquid} cx={32} cy={34} />
      {burst &&
        [
          [-16, -18, 12],
          [14, -24, -18],
        ].map(([tx, ty, r], i) => (
          <g
            key={i}
            className="illo-part illo-splash"
            style={
              {
                transform: `translate(${tx}px, ${ty}px) rotate(${r}deg)`,
                '--d': `${120 + i * 60}ms`,
              } as CSSProperties
            }
          >
            <rect
              x={27}
              y={28}
              width={10}
              height={10}
              rx={2}
              fill="#eaf6fb"
              stroke={INK}
              strokeWidth={0.9}
            />
          </g>
        ))}
      <Part burst={burst} to="translate(-18px, -40px) rotate(-26deg)">
        <rect x={2} y={25} width={60} height={10} rx={4} fill={C.bone} {...stroke} />
        <path d="M14 25 Q32 16 50 25" fill={C.bone} {...stroke} />
      </Part>
      <Part burst={burst} to="translate(16px, -34px) rotate(22deg)" delay={60}>
        <rect x={36} y={0} width={5} height={34} rx={1.5} fill={C.paper} {...stroke} />
        <path d="M36.8 6 h3.4 M36.8 14 h3.4 M36.8 22 h3.4" stroke={C.accentLight} strokeWidth={2} />
      </Part>
    </g>
  );
}

// Botella de agua (64 x 118).
function WaterBottle({ burst }: { burst: boolean }) {
  return (
    <g>
      <path
        d="M24 18 H40 V28 Q52 34 52 46 V112 Q52 118 46 118 H18 Q12 118 12 112 V46 Q12 34 24 28 Z"
        fill="#eef7fb"
        {...stroke}
      />
      <path d="M14 56 H50 V98 H14 Z" fill={C.water} />
      <path d="M12.8 66 H51.2 V84 H12.8 Z" fill={C.brandLight} />
      <path d="M22 75 h20" stroke={C.paper} strokeWidth={2} strokeLinecap="round" />
      <Droplets burst={burst} color={C.water} cx={32} cy={18} />
      <Part burst={burst} to="translate(14px, -30px) rotate(38deg)">
        <rect x={22} y={8} width={20} height={11} rx={2.5} fill={C.brand} {...stroke} />
      </Part>
    </g>
  );
}

// Limonada en vaso con rodaja de limón, menta y jengibre (64 x 118).
function Lemonade({ burst }: { burst: boolean }) {
  return (
    <g>
      <path
        d="M8 30 L56 30 L50 116 Q50 118 48 118 L16 118 Q14 118 14 116 Z"
        fill="#fffbe6"
        {...stroke}
      />
      <path d="M10.5 50 L53.5 50 L49.6 114 L14.4 114 Z" fill={C.lemonade} />
      <Droplets burst={burst} color={C.lemonade} cx={32} cy={42} />
      <Part burst={burst} to="translate(-22px, -36px) rotate(-30deg)">
        <circle cx={50} cy={30} r={13} fill={C.lemon} {...stroke} />
        <circle cx={50} cy={30} r={9} fill="#fbe98a" />
        <path
          d="M50 21 V39 M41 30 H59 M44 24 L56 36 M56 24 L44 36"
          stroke={C.lemon}
          strokeWidth={1.2}
        />
      </Part>
      <Part burst={burst} to="translate(18px, -40px) rotate(24deg)" delay={80}>
        <path d="M18 30 Q10 18 20 10 Q28 20 18 30 Z" fill={C.mint} {...stroke} />
        <path d="M22 30 Q30 16 40 18 Q36 30 22 30 Z" fill={C.mint} {...stroke} />
      </Part>
      <Part burst={burst} to="translate(-6px, -58px) rotate(12deg)" delay={140}>
        <path
          d="M26 44 q6 -6 14 -2 q2 6 -6 8 q-8 2 -8 -6 Z"
          fill={C.ginger}
          stroke={INK}
          strokeWidth={1}
        />
      </Part>
    </g>
  );
}

// Cucurucho de papas (86 x 110). `cheesy`: cheddar fundido, bacon y verdeo.
export function Fries({
  cheesy = false,
  large = false,
  burst = false,
}: {
  cheesy?: boolean;
  large?: boolean;
  burst?: boolean;
}) {
  const sticks = large ? [10, 18, 26, 34, 42, 50, 58, 66, 22, 46] : [14, 22, 30, 38, 46, 54, 62];
  return (
    <g transform={large ? 'translate(-6 -8) scale(1.14)' : undefined}>
      {/* Interior del cucurucho (borde de atrás de la boca). */}
      <Part burst={burst} to="rotate(-4deg)">
        <ellipse cx={43} cy={50} rx={39} ry={7} fill="#7a2412" {...stroke} />
      </Part>
      {sticks.map((x, i) => {
        const tilt = (i % 3) - 1;
        const top = 8 + ((i * 7) % 14);
        const tx = (x - 40) * 0.9;
        const ty = -26 - ((i * 13) % 24);
        return (
          <Part
            key={i}
            burst={burst}
            to={`translate(${tx}px, ${ty}px) rotate(${tx * 0.9}deg)`}
            delay={i * 35}
          >
            <g transform={`rotate(${tilt * 6} ${x + 3.5} ${top + 26})`}>
              <rect
                x={x}
                y={top}
                width={7}
                height={52}
                rx={1.5}
                fill={C.fries}
                stroke={INK}
                strokeWidth={1.2}
              />
              {/* Cara lateral más dorada: le da volumen al bastón. */}
              <rect x={x + 4.6} y={top + 1} width={1.8} height={50} fill={C.friesDark} />
            </g>
          </Part>
        );
      })}
      <Part burst={burst} to="rotate(-4deg)">
        {/* Cucurucho en perspectiva: boca elíptica y base curva. */}
        <path d="M4 50 A39 7 0 0 0 82 50 L72 110 Q43 116 14 110 Z" fill={C.accent} {...stroke} />
        <path d="M8 62 A36 6 0 0 0 79 62" fill="none" stroke="#962e19" strokeWidth={2} />
        <path
          d="M20 66 Q43 74 66 66"
          fill="none"
          stroke={C.paper}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </Part>
      {/* Granitos de sal volando. */}
      {burst &&
        [
          [-10, 20],
          [94, 30],
          [-4, 40],
          [88, 8],
        ].map(([cx, cy], i) => (
          <g key={i} className="illo-pop" style={{ '--d': `${420 + i * 60}ms` } as CSSProperties}>
            <rect
              x={cx}
              y={cy}
              width={2.4}
              height={2.4}
              fill={C.paper}
              stroke={INK}
              strokeWidth={0.6}
            />
          </g>
        ))}
      {cheesy && (
        <Part burst={burst} to="translate(0px, -14px)" delay={200}>
          <path
            d="M6 48 Q20 40 43 44 Q66 40 80 48 L78 54 Q74 62 70 54 Q60 58 54 54 Q48 66 42 54 Q30 58 26 54 Q20 64 16 54 Q10 58 6 48 Z"
            fill={C.cheddar}
            {...stroke}
          />
          {[18, 34, 52, 66].map((x) => (
            <rect
              key={x}
              x={x}
              y={42}
              width={6}
              height={3}
              rx={1}
              fill={C.bacon}
              stroke={INK}
              strokeWidth={0.6}
            />
          ))}
          {[26, 44, 60].map((x) => (
            <path
              key={x}
              d={`M${x} 40 l3 -3`}
              stroke={C.mint}
              strokeWidth={2}
              strokeLinecap="round"
            />
          ))}
        </Part>
      )}
    </g>
  );
}

// Aros de cebolla apilados (100 x 80).
export function Rings({ burst = false }: { burst?: boolean }) {
  const rings: [number, number, string][] = [
    [50, 64, 'translate(-18px, 6px) rotate(-8deg)'],
    [44, 48, 'translate(16px, -22px) rotate(10deg)'],
    [54, 32, 'translate(-8px, -48px) rotate(-14deg)'],
  ];
  return (
    <g>
      {burst ? (
        <ellipse cx={50} cy={80} rx={40} ry={5} fill={INK} opacity={0.08} />
      ) : (
        <ellipse cx={50} cy={74} rx={46} ry={6} fill={C.bone} stroke={INK} strokeWidth={1} />
      )}
      {rings.map(([cx, cy, to], i) => (
        <Part key={i} burst={burst} to={to} delay={i * 70}>
          {/* Aro con volumen: canto más tostado debajo de la cara de arriba. */}
          <ellipse cx={cx} cy={cy + 6} rx={34} ry={13} fill={C.chickenSide} {...stroke} />
          <ellipse cx={cx} cy={cy} rx={34} ry={13} fill={C.friesDark} {...stroke} />
          <ellipse cx={cx} cy={cy - 1} rx={18} ry={5.5} fill={C.bone} {...stroke} />
          <path
            d={`M${cx - 18} ${cy - 1} A18 5.5 0 0 1 ${cx + 18} ${cy - 1}`}
            fill="none"
            stroke={C.chickenSide}
            strokeWidth={3}
            opacity={0.7}
          />
          {[-22, -8, 8, 22].map((dx) => (
            <circle key={dx} cx={cx + dx} cy={cy + (dx % 3 ? 6 : -6)} r={1.2} fill={C.crumb} />
          ))}
        </Part>
      ))}
    </g>
  );
}

const DIP_COLOR: Record<DipKind, string> = {
  ketchup: C.ketchup,
  garlicMayo: C.garlicMayo,
  bbq: C.bbq,
  house: C.house,
};

// Potecitos de dip (26 x 20 cada uno), en fila.
export function Dips({ dips, burst = false }: { dips: DipKind[]; burst?: boolean }) {
  return (
    <g>
      {dips.map((dip, i) => (
        <g
          key={dip}
          className={burst ? 'illo-pop' : undefined}
          style={{ '--d': `${300 + i * 90}ms` } as CSSProperties}
        >
          <g transform={`translate(${i * 32} 0)`}>
            <path d="M2 6 L24 6 L21 19 L5 19 Z" fill={C.paper} {...stroke} />
            <ellipse cx={13} cy={6} rx={11} ry={3.4} fill={DIP_COLOR[dip]} {...stroke} />
          </g>
        </g>
      ))}
    </g>
  );
}

// Brownie con bocha de helado (150 x 120).
export function Brownie({ burst = false }: { burst?: boolean }) {
  return (
    <g>
      <ellipse cx={75} cy={108} rx={70} ry={11} fill={C.paper} {...stroke} />
      <path d="M30 66 L104 60 L124 72 L50 80 Z" fill={C.brownieTop} {...stroke} />
      <path d="M30 66 L50 80 L50 104 L30 92 Z" fill={C.brownie} {...stroke} />
      <path d="M50 80 L124 72 L124 96 L50 104 Z" fill={C.brownie} {...stroke} />
      {[60, 80, 100, 70, 92].map((x, i) => (
        <circle key={x} cx={x} cy={i < 3 ? 70 : 74} r={1.4} fill={C.pattyDark} />
      ))}
      {/* Migas de brownie volando. */}
      {burst &&
        [
          [18, 54, 20],
          [132, 58, -15],
          [24, 36, 40],
          [138, 40, 10],
        ].map(([x, y, r], i) => (
          <g key={i} className="illo-pop" style={{ '--d': `${380 + i * 60}ms` } as CSSProperties}>
            <rect
              x={x}
              y={y}
              width={5}
              height={4}
              rx={1}
              transform={`rotate(${r} ${x} ${y})`}
              fill={C.brownie}
              stroke={INK}
              strokeWidth={0.7}
            />
          </g>
        ))}
      <Part burst={burst} to="translate(6px, -30px) rotate(-6deg)">
        <circle cx={78} cy={50} r={22} fill={C.cream} {...stroke} />
        <path d="M58 58 Q64 70 70 60 Q76 72 82 62 Q90 70 96 58" fill={C.cream} {...stroke} />
        <path
          d="M66 40 Q72 34 80 36"
          fill="none"
          stroke={INK}
          strokeWidth={1}
          strokeOpacity={0.4}
        />
      </Part>
    </g>
  );
}

// Milkshake con crema y salsa (90 x 160).
export function Shake({ burst = false }: { burst?: boolean }) {
  return (
    <g>
      <Part burst={burst} to="rotate(3deg)">
        <path
          d="M14 56 L76 56 L68 156 Q68 158 66 158 L24 158 Q22 158 22 156 Z"
          fill={C.ddl}
          {...stroke}
        />
        <path d="M17 64 L73 64" stroke={C.cream} strokeWidth={3} strokeLinecap="round" />
        <path
          d="M30 70 Q34 90 28 110 M60 70 Q56 96 62 120"
          fill="none"
          stroke={C.brownieTop}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </Part>
      {/* Salpicadura de batido y de crema. */}
      <Droplets burst={burst} color={C.ddl} cx={45} cy={56} />
      <Droplets burst={burst} color={C.cream} cx={30} cy={40} />
      <Part burst={burst} to="translate(0px, -26px)">
        <path
          d="M12 58 Q8 44 22 42 Q22 28 38 30 Q44 18 56 26 Q72 24 70 40 Q82 44 78 58 Z"
          fill={C.cream}
          {...stroke}
        />
        <path
          d="M30 40 Q38 46 30 52 M50 34 Q58 40 52 48"
          fill="none"
          stroke={C.ddl}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </Part>
      <Part burst={burst} to="translate(18px, -40px) rotate(18deg)" delay={80}>
        <rect x={54} y={2} width={6} height={48} rx={2} fill={C.paper} {...stroke} />
        <path
          d="M54.8 10 h4.4 M54.8 20 h4.4 M54.8 30 h4.4"
          stroke={C.accentLight}
          strokeWidth={2}
        />
      </Part>
    </g>
  );
}
