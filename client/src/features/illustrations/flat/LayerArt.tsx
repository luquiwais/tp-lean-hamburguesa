import type { ReactNode } from 'react';
import { C, INK, SAUCE_COLOR, STROKE } from './palette';
import type { Layer } from './recipes';

// Arte de cada capa de la hamburguesa, en coordenadas locales: ancho fijo
// BURGER_W y alto layer.height (y = 0 arriba). Línea fina + rellenos planos.
export const BURGER_W = 180;

const stroke = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: 'round' as const };

// Borde ondulado de lado a lado: "M0 y Q... T..." (lechuga, bacon).
function wave(y: number, amp: number, step: number, from = 0, to = BURGER_W) {
  let d = `M${from} ${y}`;
  let up = true;
  for (let x = from; x < to; x += step) {
    const mid = x + step / 2;
    d += ` Q${mid} ${up ? y - amp : y + amp} ${Math.min(x + step, to)} ${y}`;
    up = !up;
  }
  return d;
}

function Seeds() {
  const seeds: [number, number, number][] = [
    [52, 16, -20],
    [78, 10, 10],
    [104, 9, -8],
    [130, 15, 20],
    [66, 26, 5],
    [96, 22, -15],
    [122, 27, 12],
  ];
  return (
    <>
      {seeds.map(([x, y, r]) => (
        <ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={3.2}
          ry={1.6}
          transform={`rotate(${r} ${x} ${y})`}
          fill={C.seed}
          stroke={INK}
          strokeWidth={0.9}
        />
      ))}
    </>
  );
}

function Rings({ y, color, inner }: { y: number; color: string; inner: string }) {
  return (
    <>
      {[30, 70, 110, 150].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={y} rx={20} ry={4} fill={color} {...stroke} />
          <ellipse cx={cx} cy={y} rx={11} ry={1.8} fill={inner} stroke={INK} strokeWidth={0.9} />
        </g>
      ))}
    </>
  );
}

function Cheese({ fill, dots }: { fill: string; dots?: string }) {
  return (
    <>
      <path
        d="M-4 0 H184 V3 L176 9 L168 3 H118 L110 8 L102 3 H48 L38 9 L30 3 H-4 Z"
        fill={fill}
        {...stroke}
      />
      {dots &&
        [20, 60, 92, 140, 160].map((x, i) => (
          <circle key={x} cx={x} cy={i % 2 ? 2 : 1.6} r={0.9} fill={dots} />
        ))}
    </>
  );
}

function Patty({ h, fill, dark }: { h: number; fill: string; dark: string }) {
  return (
    <>
      <rect x={4} y={0.5} width={172} height={h - 1} rx={h / 2.3} fill={fill} {...stroke} />
      <path
        d={`M24 ${h * 0.35} h14 M60 ${h * 0.6} h18 M100 ${h * 0.32} h16 M138 ${h * 0.58} h14`}
        stroke={dark}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </>
  );
}

const ART: Record<Layer['kind'], (layer: Layer) => ReactNode> = {
  bunTop: () => (
    <>
      <path d="M2 46 C2 16 42 1 90 1 C138 1 178 16 178 46 Z" fill={C.bun} {...stroke} />
      <path
        d="M34 20 C48 10 64 7 78 6"
        fill="none"
        stroke={C.bunLight}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Seeds />
    </>
  ),
  bunTopGf: () => (
    <>
      <path d="M4 42 C4 15 44 1 90 1 C136 1 176 15 176 42 Z" fill={C.bunGf} {...stroke} />
      {[50, 74, 98, 120, 140, 64, 110].map((x, i) => (
        <circle key={x} cx={x} cy={14 + (i % 3) * 7} r={1} fill={INK} opacity={0.35} />
      ))}
    </>
  ),
  bunBottom: () => (
    <path
      d="M4 0.5 H176 Q178.5 0.5 178.5 4 V13 Q178.5 21.5 168 21.5 H12 Q1.5 21.5 1.5 13 V4 Q1.5 0.5 4 0.5 Z"
      fill={C.bun}
      {...stroke}
    />
  ),
  bunBottomGf: () => (
    <path
      d="M6 0.5 H174 Q176.5 0.5 176.5 4 V12 Q176.5 19.5 166 19.5 H14 Q3.5 19.5 3.5 12 V4 Q3.5 0.5 6 0.5 Z"
      fill={C.bunGf}
      {...stroke}
    />
  ),
  sauce: (layer) => (
    <path
      d="M10 1 H170 Q176 1 173 4 H150 Q147 4 147 7 Q143 7 143 4 H96 Q93 4 93 7.5 Q89 7.5 89 4 H42 Q39 4 39 6 Q35 6 35 4 H8 Q4 1 10 1 Z"
      fill={SAUCE_COLOR[layer.sauce ?? 'house']}
      stroke={INK}
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
  ),
  lettuce: () => (
    <path d={`${wave(5, 4, 15, -4, 184)} L182 9 Q90 13 -2 9 Z`} fill={C.lettuce} {...stroke} />
  ),
  arugula: () => (
    <path
      d="M-2 7 L8 1 L14 6 L24 0 L32 6 L44 1 L52 7 L64 0 L72 6 L84 1 L92 7 L104 0 L112 6 L124 1 L132 7 L144 0 L152 6 L164 1 L172 6 L182 2 L180 10 Q90 12 0 10 Z"
      fill={C.arugula}
      {...stroke}
    />
  ),
  tomato: () => (
    <>
      {[6, 92].map((x) => (
        <g key={x}>
          <rect x={x} y={0.5} width={82} height={9} rx={4.5} fill={C.tomato} {...stroke} />
          {[16, 34, 52, 68].map((dx) => (
            <ellipse key={dx} cx={x + dx} cy={5} rx={3} ry={1.6} fill={C.tomatoLight} />
          ))}
        </g>
      ))}
    </>
  ),
  onion: () => <Rings y={4} color={C.onion} inner={C.bone} />,
  pickles: () => (
    <>
      {[28, 66, 106, 146].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={4} rx={18} ry={3.6} fill={C.pickle} {...stroke} />
          {[-8, 0, 8].map((dx) => (
            <circle key={dx} cx={cx + dx} cy={4} r={0.9} fill={INK} opacity={0.5} />
          ))}
        </g>
      ))}
    </>
  ),
  jalapenos: () => <Rings y={4} color={C.jalapeno} inner={C.pickle} />,
  crispyOnion: () => (
    <>
      <path d="M6 7 Q90 10 174 7" fill="none" stroke={INK} strokeWidth={1} />
      {Array.from({ length: 22 }, (_, i) => {
        const x = 10 + i * 7.6;
        return (
          <path
            key={i}
            d={`M${x} ${i % 2 ? 7 : 6} q3 -${4 + (i % 3)} 6 -1`}
            fill="none"
            stroke={C.crispy}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        );
      })}
    </>
  ),
  caramelizedOnion: () => (
    <>
      <path
        d={wave(5, 3, 10, 8, 172)}
        fill="none"
        stroke={C.caramel}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path d={wave(5, 3, 10, 8, 172)} fill="none" stroke={INK} strokeWidth={0.8} />
    </>
  ),
  egg: () => (
    <>
      <path
        d="M14 9 C10 2 40 0 62 2 C80 -1 120 0 146 2 C170 1 174 10 160 12 C120 14 60 14 22 12 C14 12 12 11 14 9 Z"
        fill={C.egg}
        {...stroke}
      />
      <ellipse cx={92} cy={6} rx={17} ry={5} fill={C.yolk} {...stroke} />
    </>
  ),
  bacon: () => (
    <>
      <path d={`${wave(2.5, 2.2, 22, 2, 178)} L178 7 Q90 10 2 7 Z`} fill={C.bacon} {...stroke} />
      <path d={wave(4.5, 1.8, 22, 10, 170)} fill="none" stroke={C.baconFat} strokeWidth={1.6} />
    </>
  ),
  cheddar: () => <Cheese fill={C.cheddar} />,
  pepperjack: () => <Cheese fill={C.pepperjack} dots={C.accentLight} />,
  provoleta: () => (
    <>
      <rect x={6} y={0.5} width={168} height={10} rx={5} fill={C.provoleta} {...stroke} />
      <path
        d="M40 2 l10 7 M80 2 l10 7 M120 2 l10 7"
        stroke={C.grill}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </>
  ),
  patty: (l) => <Patty h={l.height} fill={C.patty} dark={C.pattyDark} />,
  pattyThick: (l) => <Patty h={l.height} fill={C.patty} dark={C.pattyDark} />,
  veggie: (l) => (
    <>
      <rect
        x={6}
        y={0.5}
        width={168}
        height={l.height - 1}
        rx={l.height / 2.3}
        fill={C.veggie}
        {...stroke}
      />
      {[24, 46, 70, 96, 120, 146, 36, 84, 132].map((x, i) => (
        <circle key={x} cx={x} cy={i < 6 ? 7 : 14} r={1.4} fill={C.quinoa} />
      ))}
    </>
  ),
  chicken: (l) => (
    <>
      <path
        d={`M8 6 Q4 ${l.height / 2} 10 ${l.height - 3} Q50 ${l.height + 1} 90 ${l.height - 1} Q140 ${l.height + 1} 172 ${l.height - 4} Q178 ${l.height / 2} 170 5 Q150 -1 126 3 Q100 -1 76 3 Q44 -1 24 3 Q12 2 8 6 Z`}
        fill={C.chicken}
        {...stroke}
      />
      {[22, 40, 58, 80, 102, 124, 146, 160, 32, 70, 112, 138].map((x, i) => (
        <circle key={x} cx={x} cy={i < 8 ? 8 : 16} r={1.3} fill={C.crumb} />
      ))}
    </>
  ),
};

export function LayerArt({ layer }: { layer: Layer }) {
  return <>{ART[layer.kind](layer)}</>;
}
