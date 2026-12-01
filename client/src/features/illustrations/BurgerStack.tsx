import { useId, type CSSProperties, type ReactNode } from 'react';
import { BURGER_W, LayerArt } from './LayerArt';
import { C, INK, SAUCE_COLOR } from './palette';
import { FACE_RY, layerJitter, stackLayout, type Layer } from './recipes';
import { usePresence } from './usePresence';

type Props = {
  layers: Layer[];
  mode: 'assembled' | 'exploded';
  /** Alto disponible para la versión explotada (unidades del SVG). */
  available?: number;
  /** Etiquetas con el nombre de cada ingrediente (columna a la derecha). */
  labels?: boolean;
  x?: number;
  y?: number;
};

// Al abrir se ve armada un instante y después se desarma.
const OPEN_DELAY = 280;

// Pila de capas. Explotada: cada capa flota con un corrimiento, giro y escala
// chicos y estables (layerJitter), con sombra difusa debajo y algunas piezas
// sueltas volando; el orden y el eje se mantienen para que se lea "una
// hamburguesa desarmada". Al agregar un ingrediente su capa cae desde arriba y
// al sacarlo sale volando; el resto se reacomoda con transition.
export function BurgerStack({
  layers,
  mode,
  available = 300,
  labels = false,
  x = 0,
  y = 0,
}: Props) {
  const items = usePresence(layers);
  const all = items.map((p) => p.item);
  const exploded = mode === 'exploded';
  const { ys } = stackLayout(all, mode, available);
  const assembled = stackLayout(all, 'assembled').ys;
  const blurId = useId().replace(/:/g, '');
  const labelX = BURGER_W + 40;

  return (
    <g transform={`translate(${x} ${y})`}>
      {exploded && (
        <defs>
          <filter id={blurId} x="-20%" y="-200%" width="140%" height="500%">
            <feGaussianBlur stdDeviation="2.4" />
          </filter>
        </defs>
      )}
      {/* Se pinta de abajo hacia arriba: cada capa tapa a la de abajo (perspectiva). */}
      {items
        .map(({ item: layer, state }, i) => {
          const j = exploded ? layerJitter(layer.id) : { dx: 0, dy: 0, rot: 0, scale: 1 };
          const next = ys[i + 1];
          const gap = next === undefined ? 10 : next - ys[i]! - layer.height;
          const cls = !exploded
            ? ''
            : state === 'initial'
              ? 'illo-explode'
              : state === 'enter'
                ? 'illo-drop'
                : state === 'exit'
                  ? 'illo-exit'
                  : '';
          const style = {
            transform: exploded ? `rotate(${j.rot}deg) scale(${j.scale})` : undefined,
            '--from-x': `${-j.dx}px`,
            '--from-y': `${assembled[i]! - ys[i]! - j.dy}px`,
            '--d': `${OPEN_DELAY + Math.min(i * 28, 320)}ms`,
          } as CSSProperties;
          // Borde derecho real de la capa (para que la línea guía llegue hasta ella).
          const edge = BURGER_W / 2 + (BURGER_W / 2) * j.scale + j.dx + 4;

          return (
            <g
              key={layer.id}
              className="illo-move"
              style={{ transform: `translate(0px, ${ys[i]}px)` }}
            >
              {exploded && state !== 'exit' && (
                <ellipse
                  className="illo-label"
                  style={{ '--d': `${OPEN_DELAY + 260}ms` } as CSSProperties}
                  cx={BURGER_W / 2 + j.dx}
                  // La sombra cae sobre la cara de la capa de abajo (o el piso).
                  cy={next === undefined ? layer.height + 2 : layer.height + gap + FACE_RY * 0.5}
                  rx={(BURGER_W / 2 - 18) * j.scale}
                  ry={5}
                  fill={INK}
                  opacity={0.16}
                  filter={`url(#${blurId})`}
                />
              )}
              <g transform={`translate(${j.dx} ${j.dy})`}>
                <g className={`illo-part ${cls}`} style={style}>
                  <LayerArt layer={layer} />
                </g>
              </g>
              {labels && state !== 'exit' && (
                <g
                  className="illo-label"
                  style={{ '--d': `${OPEN_DELAY + 380 + i * 30}ms` } as CSSProperties}
                >
                  <path
                    d={`M${edge} ${layer.height / 2 + j.dy} L${labelX - 6} ${layer.height / 2}`}
                    fill="none"
                    stroke={INK}
                    strokeOpacity={0.35}
                    strokeWidth={0.8}
                    strokeDasharray="2 2"
                  />
                  <circle
                    cx={edge}
                    cy={layer.height / 2 + j.dy}
                    r={1.6}
                    fill={INK}
                    fillOpacity={0.5}
                  />
                  <text
                    x={labelX}
                    y={layer.height / 2}
                    dominantBaseline="central"
                    fontSize={11}
                    fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
                    fontWeight={state === 'enter' ? 600 : 500}
                    fill={INK}
                    fillOpacity={state === 'enter' ? 0.95 : 0.7}
                  >
                    {layer.label}
                  </text>
                </g>
              )}
            </g>
          );
        })
        .reverse()}
      {exploded && <Debris layers={all} ys={ys} />}
    </g>
  );
}

// Piezas sueltas volando a la izquierda (el lado de las etiquetas queda
// limpio): semillas del pan, gotas de salsa, un pepino, una hoja, migas.
function Debris({ layers, ys }: { layers: Layer[]; ys: number[] }) {
  const bits: ReactNode[] = [];
  const at = (kind: Layer['kind']) => layers.findIndex((l) => l.kind === kind);
  const add = (key: string, node: ReactNode, delay: number) =>
    bits.push(
      <g
        key={key}
        className="illo-pop"
        style={{ '--d': `${OPEN_DELAY + 420 + delay}ms` } as CSSProperties}
      >
        {node}
      </g>,
    );

  const top = Math.max(at('bunTop'), at('bunTopGf'));
  if (at('bunTop') >= 0) {
    const y0 = ys[top]!;
    [
      [-12, y0 + 6, 35],
      [-22, y0 + 22, -20],
      [196, y0 - 8, 12],
    ].forEach(([sx, sy, r], k) =>
      add(
        `seed-${k}`,
        <ellipse
          cx={sx}
          cy={sy}
          rx={3.2}
          ry={1.6}
          transform={`rotate(${r} ${sx} ${sy})`}
          fill={C.seed}
          stroke={INK}
          strokeWidth={0.9}
        />,
        k * 60,
      ),
    );
  }
  const sauce = at('sauce');
  if (sauce >= 0) {
    const y0 = ys[sauce]!;
    const color = SAUCE_COLOR[layers[sauce]!.sauce ?? 'house'];
    [
      [-10, y0 + 2, 2.6],
      [-18, y0 + 10, 1.8],
    ].forEach(([cx, cy, r], k) =>
      add(
        `drop-${k}`,
        <circle cx={cx} cy={cy} r={r} fill={color} stroke={INK} strokeWidth={0.8} />,
        120 + k * 60,
      ),
    );
  }
  const pickles = at('pickles');
  if (pickles >= 0) {
    const y0 = ys[pickles]!;
    add(
      'pickle',
      <ellipse
        cx={-16}
        cy={y0 - 2}
        rx={10}
        ry={3}
        transform={`rotate(-28 -16 ${y0 - 2})`}
        fill={C.pickle}
        stroke={INK}
        strokeWidth={1.1}
      />,
      200,
    );
  }
  const greens = Math.max(at('lettuce'), at('arugula'));
  if (greens >= 0) {
    const y0 = ys[greens]!;
    add(
      'leaf',
      <path
        d={`M-26 ${y0 + 4} q6 -8 14 -2 q-4 8 -14 2 Z`}
        fill={layers[greens]!.kind === 'arugula' ? C.arugula : C.lettuce}
        stroke={INK}
        strokeWidth={1}
      />,
      160,
    );
  }
  const protein = layers.findIndex((l) =>
    ['patty', 'pattyThick', 'chicken', 'veggie'].includes(l.kind),
  );
  if (protein >= 0) {
    const y0 = ys[protein]! + layers[protein]!.height / 2;
    const color = layers[protein]!.kind === 'chicken' ? C.crumb : C.pattyDark;
    [
      [-10, y0 - 2],
      [-17, y0 + 5],
      [-7, y0 + 9],
    ].forEach(([cx, cy], k) =>
      add(`crumb-${k}`, <circle cx={cx} cy={cy} r={1.4} fill={color} />, 240 + k * 40),
    );
  }
  return <>{bits}</>;
}
