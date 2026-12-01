import { useMemo, type CSSProperties, type ReactNode } from 'react';
import { cn } from 'cn';
import { BurgerStack } from './BurgerStack';
import { BURGER_W } from './LayerArt';
import {
  applyChoices,
  burgerLayers,
  sceneFor,
  sceneIngredients,
  stackLayout,
  type BurgerSpec,
  type Choice,
  type IllustratedProduct,
  type Scene,
} from './recipes';
import { Brownie, Dips, DrinkCup, Fries, Rings, Shake } from './Sides';
import { BurgerStack as FlatBurgerStack } from './flat/BurgerStack';
import { BURGER_W as FLAT_BURGER_W } from './flat/LayerArt';
import { ProductIllustration as FlatProductIllustration } from './flat/ProductIllustration';
import { burgerLayers as flatBurgerLayers, stackLayout as flatStackLayout } from './flat/recipes';

type Props = {
  product: IllustratedProduct;
  /**
   * Modificadores elegidos (personalizador). Tiene que ser estable (useMemo):
   * cada vez que cambia se recalculan las capas y se animan las diferencias.
   */
  choices?: Choice[];
  /** card: armado y quieto · hero: armado con flote suave · exploded: deconstruido. */
  mode: 'card' | 'hero' | 'exploded';
  className?: string;
};

// Ilustración de un producto. Es decorativa (aria-hidden): el nombre, la
// descripción y las opciones ya están en texto al lado.
// Armado (card, hero): el dibujo 2D original (flat/). Desarmado: la versión con volumen.
export function ProductIllustration(props: Props) {
  return props.mode === 'exploded' ? (
    <ExplodedIllustration {...props} />
  ) : (
    <FlatProductIllustration {...props} />
  );
}

function ExplodedIllustration({ product, choices, mode, className }: Props) {
  const { slug, name, type } = product;
  const base = useMemo(() => sceneFor({ slug, name, type }), [slug, name, type]);
  const scene = useMemo(() => (choices ? applyChoices(base, choices) : base), [base, choices]);
  const exploded = mode === 'exploded';
  const chips = exploded ? sceneIngredients(scene) : [];

  return (
    <div className={cn('flex size-full flex-col', className)} aria-hidden>
      {/* El dibujo ocupa lo que queda arriba; las etiquetas van debajo, sin taparlo. */}
      <div className="min-h-0 flex-1">
        <SceneSvg scene={scene} mode={mode} />
      </div>
      {chips.length > 0 && (
        <ul className="pointer-events-none flex shrink-0 flex-wrap justify-center gap-1.5 pt-2">
          {chips.map((chip, i) => (
            <li
              key={chip}
              className="illo-chip rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-ink shadow-sm ring-1 ring-line"
              style={{ '--d': `${350 + i * 70}ms` } as CSSProperties}
            >
              {chip}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Svg({ viewBox, children }: { viewBox: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      className="illo-anim size-full"
      preserveAspectRatio="xMidYMid meet"
      focusable="false"
    >
      {children}
    </svg>
  );
}

// Sombra suave debajo de cada cosa (le da apoyo al dibujo).
function Shadow({ cx, cy, rx }: { cx: number; cy: number; rx: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.09} fill="#1f2421" opacity={0.08} />;
}

function SceneSvg({ scene, mode }: { scene: Scene; mode: Props['mode'] }) {
  const burst = mode === 'exploded';

  if (scene.kind === 'burger' || scene.kind === 'combo') {
    return <BurgerScene scene={scene} mode={mode} />;
  }
  switch (scene.kind) {
    case 'fries':
      return (
        <Svg viewBox={burst ? '-46 -86 190 220' : '-14 -10 114 132'}>
          <Shadow cx={43} cy={112} rx={44} />
          <Fries cheesy={scene.side === 'cheesyFries'} large={scene.large} burst={burst} />
          {burst && (
            <g transform="translate(96 92)">
              <Dips dips={scene.dips} burst />
            </g>
          )}
        </Svg>
      );
    case 'rings':
      return (
        <Svg viewBox={burst ? '-40 -70 190 180' : '-10 -6 120 96'}>
          <Rings burst={burst} />
          {burst && (
            <g transform="translate(104 64)">
              <Dips dips={scene.dips} burst />
            </g>
          )}
        </Svg>
      );
    case 'drink':
      return (
        <Svg viewBox={burst ? '-50 -74 164 206' : '-26 -10 116 136'}>
          <Shadow cx={32} cy={120} rx={30} />
          <DrinkCup drink={scene.drink} burst={burst} />
        </Svg>
      );
    case 'brownie':
      return (
        <Svg viewBox={burst ? '-14 -40 178 176' : '-6 4 162 126'}>
          <Brownie burst={burst} />
        </Svg>
      );
    case 'shake':
      return (
        <Svg viewBox={burst ? '-46 -56 182 222' : '-30 -6 150 170'}>
          <Shadow cx={45} cy={160} rx={30} />
          <Shake burst={burst} />
        </Svg>
      );
  }
}

// Referencia de la forma armada en una esquina, para que el despiece se lea
// como "la misma hamburguesa, desarmada".
function AssembledThumb({ spec, y }: { spec: BurgerSpec; y: number }) {
  // Miniatura en el estilo 2D, igual que las cards.
  const layers = flatBurgerLayers(spec);
  const h = flatStackLayout(layers, 'assembled').height;
  const scale = Math.min(0.3, 52 / h);
  const w = FLAT_BURGER_W * scale;
  return (
    <g
      className="illo-label"
      style={{ '--d': '900ms' } as CSSProperties}
      transform={`translate(-90 ${y})`}
    >
      <rect
        x={0}
        y={-6}
        width={w + 16}
        height={h * scale + 28}
        rx={10}
        fill="#ffffff"
        stroke="#e4e1d8"
      />
      <g transform={`translate(8 2) scale(${scale})`}>
        <FlatBurgerStack layers={layers} mode="assembled" />
      </g>
      <text
        x={(w + 16) / 2}
        y={h * scale + 16}
        textAnchor="middle"
        fontSize={9}
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
        fill="#5b625e"
      >
        Armada
      </text>
    </g>
  );
}

function BurgerScene({
  scene,
  mode,
}: {
  scene: Extract<Scene, { kind: 'burger' | 'combo' }>;
  mode: Props['mode'];
}) {
  const layers = useMemo(() => burgerLayers(scene.burger), [scene.burger]);
  const exploded = mode === 'exploded';
  const total = layers.reduce((s, l) => s + l.height, 0);
  // Espacio para la versión explotada: siempre al menos 300, y más si hay
  // muchas capas, para que las etiquetas no se pisen.
  const available = Math.max(300, total + layers.length * 8);
  const height = exploded ? available : stackLayout(layers, 'assembled').height;
  const combo = scene.kind === 'combo';
  const bob = mode === 'hero' ? 'illo-bob' : undefined;

  if (!combo) {
    return (
      <Svg
        viewBox={
          exploded
            ? `-96 -16 ${BURGER_W + 290} ${height + 30}`
            : `-14 -10 ${BURGER_W + 28} ${height + 22}`
        }
      >
        {!exploded && <Shadow cx={BURGER_W / 2} cy={height + 4} rx={BURGER_W / 2} />}
        {exploded && <AssembledThumb spec={scene.burger} y={height - 74} />}
        <g className={bob}>
          <BurgerStack
            layers={layers}
            mode={exploded ? 'exploded' : 'assembled'}
            available={available}
            labels={exploded}
          />
        </g>
      </Svg>
    );
  }

  // Combo: bebida atrás a la izquierda, acompañamiento adelante y la hamburguesa.
  const side =
    scene.side === 'rings' ? (
      <Rings burst={exploded} />
    ) : (
      <Fries cheesy={scene.side === 'cheesyFries'} burst={exploded} />
    );
  const sideH = scene.side === 'rings' ? 80 : 110;

  if (exploded) {
    // Bebida a la izquierda, acompañamiento al medio y la hamburguesa explotada.
    const burgerX = 104;
    return (
      <Svg viewBox={`-96 -60 ${burgerX + BURGER_W + 236} ${height + 80}`}>
        <g transform={`translate(-80 ${height - 118})`}>
          <DrinkCup drink={scene.drink} burst />
        </g>
        <g
          transform={`translate(${scene.side === 'rings' ? -2 : 8} ${height - sideH * 0.9 + 2}) scale(0.9)`}
        >
          {side}
        </g>
        <BurgerStack layers={layers} mode="exploded" available={available} labels x={burgerX} />
      </Svg>
    );
  }

  // Armado (card / hero): composición compacta.
  const scale = 0.78;
  const bw = BURGER_W * scale;
  const bh = height * scale;
  const floor = 132;
  return (
    <Svg viewBox="-8 -6 236 150">
      <Shadow cx={110} cy={floor + 2} rx={108} />
      <g transform={`translate(6 ${floor - 118 - 2})`}>
        <DrinkCup drink={scene.drink} />
      </g>
      <g transform={`translate(${220 - 86 * 0.85} ${floor - sideH * 0.85}) scale(0.85)`}>{side}</g>
      <g className={bob}>
        <g transform={`translate(${110 - bw / 2 - 8} ${floor - bh}) scale(${scale})`}>
          <BurgerStack layers={layers} mode="assembled" />
        </g>
      </g>
    </Svg>
  );
}
