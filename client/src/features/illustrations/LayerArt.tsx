import type { ReactNode } from 'react';
import { C, INK, SAUCE_COLOR, STROKE } from './palette';
import { FACE_RY, type Layer } from './recipes';

// Arte de cada capa en vista 3/4 desde arriba: cara superior elíptica + canto
// (grosor) visible, así el queso o la salsa tienen volumen y no son líneas.
// Coordenadas locales: ancho BURGER_W, alto layer.height; la cara superior
// está centrada en (CX, FACE_RY).
export const BURGER_W = 180;
const CX = BURGER_W / 2;
const RY = FACE_RY;

const stroke = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: 'round' as const };
const thin = { stroke: INK, strokeWidth: 1, strokeLinejoin: 'round' as const };

// Canto de un disco: mitad delantera de la cara de arriba, bajada, mitad
// delantera de la cara de abajo y subida.
function sidePath(cx: number, cy: number, rx: number, ry: number, t: number) {
  return `M${cx - rx} ${cy} L${cx - rx} ${cy + t} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + t} L${cx + rx} ${cy} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy} Z`;
}

function Disc({
  rx,
  ry = RY,
  t,
  cx = CX,
  cy = RY,
  top,
  side,
  children,
}: {
  rx: number;
  ry?: number;
  t: number;
  cx?: number;
  cy?: number;
  top: string;
  side: string;
  children?: ReactNode;
}) {
  return (
    <g>
      <path d={sidePath(cx, cy, rx, ry, t)} fill={side} {...stroke} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={top} {...stroke} />
      {children}
    </g>
  );
}

// Elipse de borde ondulado (lechuga, salsa, huevo): el radio oscila con el ángulo.
function wavyEllipse(cx: number, cy: number, rx: number, ry: number, waves: number, amp: number) {
  const n = 96;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const f = 1 + amp * Math.sin(waves * a);
    const x = cx + rx * f * Math.cos(a);
    const y = cy + ry * f * Math.sin(a);
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `${d}Z`;
}

function Seeds({ items }: { items: [number, number, number][] }) {
  return (
    <>
      {items.map(([x, y, r]) => (
        <ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={3.2}
          ry={1.5}
          transform={`rotate(${r} ${x} ${y})`}
          fill={C.seed}
          stroke={INK}
          strokeWidth={0.9}
        />
      ))}
    </>
  );
}

// Pan de arriba: domo con base elíptica; el borde inferior más tostado.
function BunTop({ fill, seeds, h }: { fill: string; seeds: boolean; h: number }) {
  const base = h - RY;
  const lift = base - 4;
  return (
    <g>
      <path
        d={`M4 ${base} C4 ${base - lift * 1.15} 176 ${base - lift * 1.15} 176 ${base} A86 ${RY} 0 0 1 4 ${base} Z`}
        fill={fill}
        {...stroke}
      />
      <path
        d={`M4 ${base} A86 ${RY} 0 0 0 176 ${base} A86 ${RY * 0.55} 0 0 1 4 ${base} Z`}
        fill={C.bunSide}
        opacity={seeds ? 0.6 : 0.35}
      />
      <path d={`M4 ${base} A86 ${RY} 0 0 0 176 ${base}`} fill="none" {...stroke} />
      <path
        d={`M36 ${base * 0.42} C52 ${base * 0.26} 70 ${base * 0.2} 88 ${base * 0.2}`}
        fill="none"
        stroke={seeds ? C.bunLight : '#ece0bd'}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {seeds ? (
        <Seeds
          items={[
            [58, base * 0.36, -24],
            [84, base * 0.26, 8],
            [110, base * 0.28, -10],
            [134, base * 0.4, 22],
            [70, base * 0.56, 4],
            [100, base * 0.5, -16],
            [124, base * 0.62, 14],
            [46, base * 0.66, 30],
            [146, base * 0.7, -26],
          ]}
        />
      ) : (
        [52, 76, 100, 122, 142, 66, 112].map((x, i) => (
          <circle
            key={x}
            cx={x}
            cy={base * (0.32 + (i % 3) * 0.14)}
            r={1}
            fill={INK}
            opacity={0.35}
          />
        ))
      )}
    </g>
  );
}

// Feta de queso cuadrada vista en perspectiva (rombo achatado) con las
// puntas cayendo y un brillo.
function CheeseSlice({ top, side, dots }: { top: string; side: string; dots?: string }) {
  const l = -6;
  const r = 186;
  const back = RY - 15;
  const front = RY + 15;
  return (
    <g>
      {/* Puntas que caen (detrás del rombo, se ven colgando). */}
      <path
        d={`M${l + 2} ${RY} Q${l - 2} ${RY + 10} ${l + 6} ${RY + 14} Q${l + 14} ${RY + 10} ${l + 16} ${RY + 3} Z`}
        fill={side}
        {...thin}
      />
      <path
        d={`M${r - 2} ${RY} Q${r + 2} ${RY + 10} ${r - 6} ${RY + 14} Q${r - 14} ${RY + 10} ${r - 16} ${RY + 3} Z`}
        fill={side}
        {...thin}
      />
      <path
        d={`M${CX - 12} ${front - 2} Q${CX - 10} ${front + 12} ${CX} ${front + 13} Q${CX + 10} ${front + 12} ${CX + 12} ${front - 2} Z`}
        fill={side}
        {...thin}
      />
      {/* Canto delantero (grosor de la feta). */}
      <path
        d={`M${l} ${RY} L${CX} ${front} L${r} ${RY} L${r} ${RY + 3} L${CX} ${front + 3} L${l} ${RY + 3} Z`}
        fill={side}
        {...thin}
      />
      <path d={`M${l} ${RY} L${CX} ${back} L${r} ${RY} L${CX} ${front} Z`} fill={top} {...stroke} />
      <path
        d={`M${CX - 46} ${RY - 3} L${CX - 14} ${back + 4}`}
        stroke="#ffffff"
        strokeOpacity={0.55}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {dots &&
        [
          [60, RY + 2],
          [92, RY - 6],
          [120, RY + 4],
          [140, RY - 2],
          [74, RY + 8],
        ].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.1} fill={dots} />)}
    </g>
  );
}

// Rodajas chicas (pepinos, cebolla, jalapeños) desparramadas sobre la capa.
const SLICES: [number, number][] = [
  [36, RY - 2],
  [74, RY + 5],
  [112, RY - 4],
  [148, RY + 3],
  [92, RY - 9],
];

function Rings({
  outer,
  inner,
  side,
  seeds,
}: {
  outer: string;
  inner: string;
  side: string;
  seeds?: boolean;
}) {
  return (
    <>
      {SLICES.slice(0, 4).map(([cx, cy]) => (
        <g key={cx}>
          <path d={sidePath(cx, cy, 24, 7, 2.5)} fill={side} {...thin} />
          <ellipse cx={cx} cy={cy} rx={24} ry={7} fill={outer} {...thin} />
          <ellipse cx={cx} cy={cy} rx={14} ry={3.8} fill={inner} stroke={INK} strokeWidth={0.8} />
          {seeds &&
            [-5, 0, 5].map((dx) => <circle key={dx} cx={cx + dx} cy={cy} r={0.9} fill={C.seed} />)}
        </g>
      ))}
    </>
  );
}

// Tira de bacon ondulada en perspectiva (con su grosor y la veta de grasa).
function BaconStrip({
  y,
  from,
  to,
  phase,
}: {
  y: number;
  from: number;
  to: number;
  phase: number;
}) {
  const pts: [number, number][] = [];
  for (let x = from; x <= to; x += 6) pts.push([x, y + 3.2 * Math.sin(x / 13 + phase)]);
  const top = pts.map(([x, py], i) => `${i ? 'L' : 'M'}${x} ${py.toFixed(1)}`).join(' ');
  const bottom = [...pts]
    .reverse()
    .map(([x, py]) => `L${x} ${(py + 7).toFixed(1)}`)
    .join(' ');
  const edge = [...pts]
    .reverse()
    .map(([x, py]) => `L${x} ${(py + 9.5).toFixed(1)}`)
    .join(' ');
  const fat = pts.map(([x, py], i) => `${i ? 'L' : 'M'}${x} ${(py + 3.5).toFixed(1)}`).join(' ');
  return (
    <g>
      <path d={`${top} ${edge} Z`} fill={C.baconDark} {...thin} />
      <path d={`${top} ${bottom} Z`} fill={C.bacon} {...thin} />
      <path d={fat} fill="none" stroke={C.baconFat} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

const ART: Record<Layer['kind'], (layer: Layer) => ReactNode> = {
  bunTop: (l) => <BunTop fill={C.bun} seeds h={l.height} />,
  bunTopGf: (l) => <BunTop fill={C.bunGf} seeds={false} h={l.height} />,
  bunBottom: () => <Disc rx={86} t={16} top={C.bunCrumb} side={C.bun} />,
  bunBottomGf: () => <Disc rx={84} t={14} top="#efe3c4" side={C.bunGf} />,
  sauce: (l) => {
    const color = SAUCE_COLOR[l.sauce ?? 'house'];
    return (
      <g>
        {[54, 104, 132].map((x, i) => (
          <path
            key={x}
            d={`M${x - 4} ${RY + 8} Q${x - 4} ${RY + 15 + i * 2} ${x} ${RY + 16 + i * 2} Q${x + 4} ${RY + 15 + i * 2} ${x + 4} ${RY + 8} Z`}
            fill={color}
            {...thin}
          />
        ))}
        <path
          d={wavyEllipse(CX, RY, 78, 12, 5, 0.07)}
          fill={color}
          stroke={INK}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <ellipse cx={CX - 26} cy={RY - 4} rx={18} ry={3} fill="#ffffff" opacity={0.35} />
      </g>
    );
  },
  lettuce: () => (
    <g>
      <path d={wavyEllipse(CX, RY + 4, 94, 15, 12, 0.07)} fill={C.lettuceDark} {...stroke} />
      <path d={wavyEllipse(CX, RY, 92, 14, 12, 0.08)} fill={C.lettuce} {...stroke} />
      <path
        d={`M${CX} ${RY} Q${CX - 30} ${RY - 4} ${CX - 64} ${RY - 2} M${CX} ${RY} Q${CX + 30} ${RY + 4} ${CX + 62} ${RY + 2} M${CX} ${RY} Q${CX - 6} ${RY + 8} ${CX - 20} ${RY + 11}`}
        fill="none"
        stroke="#a9d68a"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </g>
  ),
  arugula: () => (
    <g>
      <path d={wavyEllipse(CX, RY + 3, 92, 14, 20, 0.12)} fill={C.arugulaDark} {...stroke} />
      <path d={wavyEllipse(CX, RY, 90, 13, 20, 0.13)} fill={C.arugula} {...stroke} />
    </g>
  ),
  tomato: () => (
    <g>
      {(
        [
          [CX, RY - 5, 34],
          [50, RY + 2, 38],
          [130, RY + 2, 38],
        ] as [number, number, number][]
      ).map(([cx, cy, rx]) => (
        <Disc key={cx} cx={cx} cy={cy} rx={rx} ry={11} t={5} top={C.tomato} side={C.tomatoSide}>
          <ellipse cx={cx} cy={cy} rx={rx * 0.72} ry={7.5} fill={C.tomatoLight} />
          {[-0.4, -0.15, 0.15, 0.4].map((f) => (
            <ellipse
              key={f}
              cx={cx + rx * f}
              cy={cy + (f > 0 ? 1.5 : -1.5)}
              rx={2.4}
              ry={1.3}
              fill="#fbe3c3"
            />
          ))}
        </Disc>
      ))}
    </g>
  ),
  onion: () => <Rings outer={C.onion} inner="#ece2ea" side={C.onionSide} />,
  jalapenos: () => <Rings outer={C.jalapeno} inner={C.pickle} side="#356a1f" seeds />,
  pickles: () => (
    <>
      {SLICES.map(([cx, cy]) => (
        <g key={cx}>
          <path d={sidePath(cx, cy, 19, 6, 2.5)} fill={C.pickleSide} {...thin} />
          <ellipse cx={cx} cy={cy} rx={19} ry={6} fill={C.pickle} {...thin} />
          <ellipse cx={cx} cy={cy} rx={13} ry={3.8} fill={C.pickleInner} />
          {[-6, -2, 2, 6].map((dx) => (
            <circle
              key={dx}
              cx={cx + dx}
              cy={cy + (dx % 4 ? 1 : -1)}
              r={0.9}
              fill={INK}
              opacity={0.45}
            />
          ))}
        </g>
      ))}
    </>
  ),
  crispyOnion: () => (
    <>
      {Array.from({ length: 34 }, (_, i) => {
        const a = (i * 137.5 * Math.PI) / 180;
        const r = Math.sqrt((i + 0.5) / 34);
        const x = CX + 80 * r * Math.cos(a);
        const y = RY + 12 * r * Math.sin(a);
        return (
          <path
            key={i}
            d={`M${x.toFixed(1)} ${y.toFixed(1)} q3 -${3 + (i % 3)} 6 -0.5`}
            fill="none"
            stroke={i % 4 ? C.crispy : C.caramel}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        );
      })}
    </>
  ),
  caramelizedOnion: () => (
    <>
      {[
        [20, RY - 4],
        [60, RY + 4],
        [96, RY - 8],
        [120, RY + 6],
        [40, RY + 8],
        [140, RY - 2],
      ].map(([x, y], i) => {
        const d = `M${x} ${y} q8 -5 16 0 t16 0`;
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={C.caramel} strokeWidth={3.4} strokeLinecap="round" />
            <path d={d} fill="none" stroke={INK} strokeWidth={0.7} />
          </g>
        );
      })}
    </>
  ),
  egg: () => (
    <g>
      <path d={wavyEllipse(CX - 4, RY + 4, 76, 14, 6, 0.1)} fill={C.eggSide} {...stroke} />
      <path d={wavyEllipse(CX - 4, RY, 76, 14, 6, 0.1)} fill={C.egg} {...stroke} />
      <path
        d={`M${CX - 14} ${RY} A18 7.5 0 0 0 ${CX + 22} ${RY} L${CX + 22} ${RY - 3} A18 7.5 0 0 1 ${CX - 14} ${RY - 3} Z`}
        fill="#d99a2a"
        {...thin}
      />
      <ellipse cx={CX + 4} cy={RY - 3} rx={18} ry={7.5} fill={C.yolk} {...thin} />
      <ellipse cx={CX - 2} cy={RY - 5} rx={5} ry={2} fill="#ffffff" opacity={0.6} />
    </g>
  ),
  bacon: () => (
    <g>
      <BaconStrip y={RY - 8} from={14} to={170} phase={0} />
      <BaconStrip y={RY + 2} from={4} to={160} phase={1.8} />
    </g>
  ),
  cheddar: () => <CheeseSlice top={C.cheddar} side={C.cheddarSide} />,
  pepperjack: () => <CheeseSlice top={C.pepperjack} side={C.pepperjackSide} dots={C.accentLight} />,
  provoleta: () => (
    <Disc rx={76} t={6} top={C.provoleta} side={C.provoletaSide}>
      <path
        d={`M${CX - 40} ${RY - 6} l14 10 M${CX - 8} ${RY - 8} l16 12 M${CX + 26} ${RY - 7} l14 10`}
        stroke={C.grill}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Disc>
  ),
  patty: () => <Patty t={12} />,
  pattyThick: () => <Patty t={18} />,
  veggie: () => (
    <Disc rx={80} t={13} top={C.veggie} side={C.veggieSide}>
      {[
        [56, RY - 4],
        [80, RY + 6],
        [104, RY - 6],
        [126, RY + 4],
        [70, RY - 8],
        [116, RY + 9],
        [146, RY - 1],
        [36, RY + 2],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={1.5} fill={C.quinoa} />
      ))}
    </Disc>
  ),
  chicken: () => (
    <g>
      <path d={sidePath(CX, RY, 82, RY, 14)} fill={C.chickenSide} {...stroke} />
      <path d={wavyEllipse(CX, RY, 82, RY, 9, 0.05)} fill={C.chicken} {...stroke} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i * 137.5 * Math.PI) / 180;
        const r = Math.sqrt((i + 0.5) / 16) * 0.85;
        return (
          <circle
            key={i}
            cx={CX + 78 * r * Math.cos(a)}
            cy={RY + 13 * r * Math.sin(a)}
            r={1.4}
            fill={C.crumb}
          />
        );
      })}
      {Array.from({ length: 6 }, (_, i) => (
        <circle key={`s${i}`} cx={20 + i * 28} cy={RY + 21} r={1.2} fill={C.crumb} />
      ))}
    </g>
  ),
};

// Medallón: disco con canto oscuro y la marca de la plancha arriba.
function Patty({ t }: { t: number }) {
  return (
    <Disc rx={84} t={t} top={C.patty} side={C.pattySide}>
      <path
        d={`M44 ${RY - 4} q10 -4 20 0 M80 ${RY + 4} q12 -4 22 0 M118 ${RY - 6} q10 -3 18 0 M60 ${RY + 8} q8 -3 14 0 M100 ${RY - 10} q8 -3 14 0 M130 ${RY + 6} q8 -3 14 0`}
        fill="none"
        stroke={C.pattyDark}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <ellipse cx={CX - 30} cy={RY - 6} rx={20} ry={3} fill="#ffffff" opacity={0.12} />
    </Disc>
  );
}

export function LayerArt({ layer }: { layer: Layer }) {
  return <>{ART[layer.kind](layer)}</>;
}
