// Modelo de las ilustraciones: qué se dibuja para cada producto y cómo lo
// cambian los modificadores elegidos. Es lógica pura (sin React) y testeada.
//
// El catálogo puede crecer desde el admin: si un producto no está en las
// recetas, se infiere por nombre/tipo ("pollo" -> pechuga, "doble" -> 2
// medallones, combo -> hamburguesa + papas + bebida, etc.).

export type SauceKind = 'house' | 'bbq' | 'mayo' | 'spicy' | 'chimichurri' | 'garlic';
export type CheeseKind = 'cheddar' | 'pepperjack' | 'provoleta';
export type Protein = 'beef' | 'chicken' | 'veggie';
export type DrinkKind = 'cola' | 'lemonLime' | 'orange' | 'water' | 'lemonade';
export type SideKind = 'fries' | 'cheesyFries' | 'rings';
export type DipKind = 'ketchup' | 'garlicMayo' | 'bbq' | 'house';

export interface BurgerSpec {
  bun: 'potato' | 'glutenFree';
  sauce: SauceKind | null;
  lettuce: boolean;
  arugula: boolean;
  tomato: boolean;
  onion: boolean;
  crispyOnion: boolean;
  caramelizedOnion: boolean;
  pickles: boolean;
  jalapenos: boolean;
  egg: boolean;
  bacon: number;
  protein: Protein;
  /** Cantidad de medallones (o piezas de la proteína). */
  patties: number;
  thick: boolean;
  /** Queso de la receta: una feta por medallón. */
  cheese: CheeseKind | null;
  /** Fetas de "Cheddar extra" (arriba del primer medallón). */
  extraCheddar: number;
}

export type Scene =
  | { kind: 'burger'; burger: BurgerSpec }
  | { kind: 'combo'; burger: BurgerSpec; side: SideKind; drink: DrinkKind }
  | { kind: 'fries'; side: 'fries' | 'cheesyFries'; large: boolean; dips: DipKind[] }
  | { kind: 'rings'; dips: DipKind[] }
  | { kind: 'drink'; drink: DrinkKind }
  | { kind: 'brownie' }
  | { kind: 'shake' };

export interface IllustratedProduct {
  slug: string;
  name: string;
  type?: 'simple' | 'combo';
}

export interface Choice {
  name: string;
  quantity: number;
}

const BASE: BurgerSpec = {
  bun: 'potato',
  sauce: null,
  lettuce: false,
  arugula: false,
  tomato: false,
  onion: false,
  crispyOnion: false,
  caramelizedOnion: false,
  pickles: false,
  jalapenos: false,
  egg: false,
  bacon: 0,
  protein: 'beef',
  patties: 1,
  thick: false,
  cheese: null,
  extraCheddar: 0,
};

const burger = (spec: Partial<BurgerSpec>): BurgerSpec => ({ ...BASE, ...spec });

// Recetas del seed (supabase/seed.sql), según la descripción de cada una.
const BURGERS: Record<string, BurgerSpec> = {
  clasica: burger({ sauce: 'house', onion: true, pickles: true, cheese: 'cheddar' }),
  'doble-cheddar': burger({ sauce: 'house', onion: true, cheese: 'cheddar', patties: 2 }),
  'triple-smash': burger({ pickles: true, cheese: 'cheddar', patties: 3 }),
  'bacon-crispy': burger({ sauce: 'bbq', bacon: 1, cheese: 'cheddar', patties: 2 }),
  'la-criolla': burger({
    sauce: 'chimichurri',
    arugula: true,
    tomato: true,
    cheese: 'provoleta',
    thick: true,
  }),
  picante: burger({
    sauce: 'spicy',
    crispyOnion: true,
    jalapenos: true,
    cheese: 'pepperjack',
    patties: 2,
  }),
  'pollo-crispy': burger({ sauce: 'mayo', lettuce: true, tomato: true, protein: 'chicken' }),
  veggie: burger({
    sauce: 'garlic',
    lettuce: true,
    tomato: true,
    cheese: 'cheddar',
    protein: 'veggie',
  }),
};

// Saca tildes y pasa a minúsculas: "Jalapeños" -> "jalapenos".
export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function inferBurger(text: string): BurgerSpec {
  for (const [slug, spec] of Object.entries(BURGERS)) {
    if (text.includes(slug.replace(/-/g, ' '))) return spec;
  }
  if (text.includes('pollo') || text.includes('chicken')) return BURGERS['pollo-crispy']!;
  if (text.includes('veggie') || text.includes('vegan')) return BURGERS.veggie!;
  const patties = text.includes('triple') ? 3 : text.includes('doble') ? 2 : 1;
  const base = text.includes('bacon') ? BURGERS['bacon-crispy']! : BURGERS.clasica!;
  return { ...base, patties };
}

function drinkFrom(text: string): DrinkKind | null {
  if (text.includes('limonada')) return 'lemonade';
  if (text.includes('agua')) return 'water';
  if (text.includes('lima') || text.includes('limon')) return 'lemonLime';
  if (text.includes('naranja')) return 'orange';
  if (text.includes('cola') || text.includes('gaseosa')) return 'cola';
  return null;
}

function sideFrom(text: string): SideKind | null {
  if (text.includes('aros')) return 'rings';
  if (text.includes('cheddar') && text.includes('papa')) return 'cheesyFries';
  if (text.includes('papa')) return 'fries';
  return null;
}

// Escena base del producto (antes de aplicar modificadores).
export function sceneFor(product: IllustratedProduct): Scene {
  const slug = normalize(product.slug);
  const text = `${slug.replace(/-/g, ' ')} ${normalize(product.name)}`;

  if (product.type === 'combo' || slug.startsWith('combo')) {
    const burgerSlug = slug.replace(/^combo-/, '');
    return {
      kind: 'combo',
      burger: BURGERS[burgerSlug] ?? inferBurger(text),
      side: 'fries',
      drink: 'cola',
    };
  }
  if (BURGERS[slug]) return { kind: 'burger', burger: BURGERS[slug] };
  if (text.includes('milkshake') || text.includes('batido')) return { kind: 'shake' };
  if (text.includes('brownie') || text.includes('helado') || text.includes('postre')) {
    return { kind: 'brownie' };
  }
  const side = sideFrom(text);
  if (side === 'rings') return { kind: 'rings', dips: [] };
  if (side) return { kind: 'fries', side, large: false, dips: [] };
  const drink = drinkFrom(text);
  if (drink) return { kind: 'drink', drink };
  return { kind: 'burger', burger: inferBurger(text) };
}

const DIPS: [string, DipKind][] = [
  ['ketchup', 'ketchup'],
  ['mayo de ajo', 'garlicMayo'],
  ['barbacoa', 'bbq'],
  ['salsa de la casa', 'house'],
];

// Aplica a una hamburguesa los modificadores de los grupos pan / extras / quitar.
function applyToBurger(spec: BurgerSpec, choices: Choice[]): BurgerSpec {
  const b = { ...spec };
  for (const { name, quantity } of choices) {
    const n = normalize(name);
    if (n.includes('sin tacc')) b.bun = 'glutenFree';
    else if (n === 'sin cebolla') {
      b.onion = false;
      b.crispyOnion = false;
    } else if (n === 'sin pepinos') b.pickles = false;
    else if (n === 'sin tomate') b.tomato = false;
    else if (n === 'sin lechuga') {
      b.lettuce = false;
      b.arugula = false;
    } else if (n.startsWith('sin salsa')) b.sauce = null;
    else if (n === 'sin cheddar') b.cheese = b.cheese === 'cheddar' ? null : b.cheese;
    else if (n.includes('cheddar extra')) b.extraCheddar += quantity;
    else if (n === 'bacon' || n === 'panceta') b.bacon += quantity;
    else if (n.includes('medallon extra')) b.patties += quantity;
    else if (n.includes('huevo')) b.egg = true;
    else if (n.includes('cebolla caramelizada')) b.caramelizedOnion = true;
    else if (n.includes('jalapeno')) b.jalapenos = true;
  }
  return b;
}

// Escena final con lo que eligió el cliente en el personalizador.
export function applyChoices(scene: Scene, choices: Choice[]): Scene {
  const names = choices.map((c) => normalize(c.name));
  const dips = DIPS.filter(([label]) => names.includes(label)).map(([, dip]) => dip);

  switch (scene.kind) {
    case 'burger':
      return { ...scene, burger: applyToBurger(scene.burger, choices) };
    case 'combo': {
      let side = scene.side;
      let drink = scene.drink;
      for (const n of names) {
        side = sideFrom(n) ?? side;
        drink = drinkFrom(n) ?? drink;
      }
      return { ...scene, burger: applyToBurger(scene.burger, choices), side, drink };
    }
    case 'fries':
      return { ...scene, large: names.includes('grande'), dips };
    case 'rings':
      return { ...scene, dips };
    case 'drink': {
      if (scene.drink === 'water' || scene.drink === 'lemonade') return scene;
      const flavor = names.map(drinkFrom).find(Boolean);
      return flavor ? { ...scene, drink: flavor } : scene;
    }
    default:
      return scene;
  }
}

// ---------------------------------------------------------------------
// Capas de una hamburguesa (de arriba hacia abajo), con ids estables: al
// agregar o sacar un ingrediente, React monta o desmonta SOLO esa capa y se
// puede animar su entrada o salida.
// ---------------------------------------------------------------------

export type LayerKind =
  | 'bunTop'
  | 'bunTopGf'
  | 'sauce'
  | 'lettuce'
  | 'arugula'
  | 'tomato'
  | 'onion'
  | 'crispyOnion'
  | 'caramelizedOnion'
  | 'pickles'
  | 'jalapenos'
  | 'egg'
  | 'bacon'
  | 'cheddar'
  | 'pepperjack'
  | 'provoleta'
  | 'patty'
  | 'pattyThick'
  | 'chicken'
  | 'veggie'
  | 'bunBottom'
  | 'bunBottomGf';

export interface Layer {
  id: string;
  kind: LayerKind;
  label: string;
  /** Alto en unidades del SVG (el ancho es fijo). */
  height: number;
  sauce?: SauceKind;
}

// Vista 3/4 desde arriba: cada capa es una cara superior elíptica (alto
// 2 * FACE_RY) más su grosor visible (el canto). El alto total de la capa es
// 2 * FACE_RY + grosor; el pan de arriba suma el domo.
export const FACE_RY = 9; // intermedio entre perfil 2D y vista 3/4 (16 se veía demasiado desde arriba)

const THICKNESS: Record<LayerKind, number> = {
  bunTop: 32,
  bunTopGf: 28,
  sauce: 7,
  lettuce: 6,
  arugula: 5,
  tomato: 5,
  onion: 3,
  crispyOnion: 4,
  caramelizedOnion: 4,
  pickles: 3,
  jalapenos: 3,
  egg: 6,
  bacon: 6,
  cheddar: 10,
  pepperjack: 10,
  provoleta: 6,
  patty: 12,
  pattyThick: 18,
  chicken: 14,
  veggie: 13,
  bunBottom: 16,
  bunBottomGf: 14,
};

export const LAYER_HEIGHT = Object.fromEntries(
  Object.entries(THICKNESS).map(([kind, t]) => [kind, 2 * FACE_RY + t]),
) as Record<LayerKind, number>;

const SAUCE_LABEL: Record<SauceKind, string> = {
  house: 'Salsa de la casa',
  bbq: 'Barbacoa ahumada',
  mayo: 'Mayo de limón',
  spicy: 'Mayo picante',
  chimichurri: 'Chimichurri',
  garlic: 'Mayo de ajo',
};

const CHEESE_LABEL: Record<CheeseKind, string> = {
  cheddar: 'Cheddar',
  pepperjack: 'Pepper jack',
  provoleta: 'Provoleta grillada',
};

export function burgerLayers(b: BurgerSpec): Layer[] {
  const layers: Layer[] = [];
  const push = (id: string, kind: LayerKind, label: string, extra?: Partial<Layer>) =>
    layers.push({ id, kind, label, height: LAYER_HEIGHT[kind], ...extra });
  const gf = b.bun === 'glutenFree';

  push('bun-top', gf ? 'bunTopGf' : 'bunTop', gf ? 'Pan sin TACC' : 'Pan de papa');
  if (b.sauce) push('sauce', 'sauce', SAUCE_LABEL[b.sauce], { sauce: b.sauce });
  if (b.lettuce) push('lettuce', 'lettuce', 'Lechuga');
  if (b.arugula) push('arugula', 'arugula', 'Rúcula');
  if (b.tomato) push('tomato', 'tomato', 'Tomate');
  if (b.onion) push('onion', 'onion', 'Cebolla');
  if (b.crispyOnion) push('crispy-onion', 'crispyOnion', 'Cebolla crispy');
  if (b.caramelizedOnion) push('caramelized-onion', 'caramelizedOnion', 'Cebolla caramelizada');
  if (b.pickles) push('pickles', 'pickles', 'Pepinos');
  if (b.jalapenos) push('jalapenos', 'jalapenos', 'Jalapeños');
  if (b.egg) push('egg', 'egg', 'Huevo a la plancha');
  for (let i = 0; i < b.bacon; i++) push(`bacon-${i}`, 'bacon', 'Bacon');

  const patties = Math.max(1, b.patties);
  for (let i = 0; i < patties; i++) {
    if (i === 0) {
      for (let k = 0; k < b.extraCheddar; k++) {
        push(`cheddar-extra-${k}`, 'cheddar', 'Cheddar extra');
      }
    }
    if (b.cheese) push(`cheese-${i}`, b.cheese, CHEESE_LABEL[b.cheese]);
    if (b.protein === 'chicken') push(`protein-${i}`, 'chicken', 'Pechuga crispy');
    else if (b.protein === 'veggie') push(`protein-${i}`, 'veggie', 'Medallón veggie');
    else if (b.thick) push(`protein-${i}`, 'pattyThick', 'Medallón de 180 g');
    else push(`protein-${i}`, 'patty', 'Medallón smash');
  }
  push('bun-bottom', gf ? 'bunBottomGf' : 'bunBottom', gf ? 'Base sin TACC' : 'Base de papa');
  return layers;
}

// Posiciones verticales de cada capa: armada (pegadas, apenas solapadas) o
// "explotada" (separadas para que se vea cada ingrediente).
export function stackLayout(
  layers: Layer[],
  mode: 'assembled' | 'exploded',
  available = 0,
): { ys: number[]; height: number } {
  const total = layers.reduce((s, l) => s + l.height, 0);
  // Armada: cada capa se apoya sobre la cara de la de abajo (se solapan las
  // elipses y solo queda a la vista el grosor de cada una).
  let gap = -2 * FACE_RY + 1;
  if (mode === 'exploded') {
    const free = available - total;
    gap = layers.length > 1 ? Math.min(16, Math.max(2, free / (layers.length - 1))) : 0;
  }
  const ys: number[] = [];
  let y = 0;
  for (const l of layers) {
    ys.push(y);
    y += l.height + gap;
  }
  return { ys, height: y - gap };
}

// ---------------------------------------------------------------------
// Ingredientes como etiquetas (para lo que no es hamburguesa: en la
// hamburguesa cada capa ya lleva su etiqueta dentro del dibujo).
// ---------------------------------------------------------------------

export const SIDE_LABEL: Record<SideKind, string> = {
  fries: 'Papas clásicas',
  cheesyFries: 'Papas con cheddar y bacon',
  rings: 'Aros de cebolla',
};

export const DRINK_LABEL: Record<DrinkKind, string> = {
  cola: 'Gaseosa cola',
  lemonLime: 'Gaseosa lima-limón',
  orange: 'Gaseosa de naranja',
  water: 'Agua sin gas',
  lemonade: 'Limonada de la casa',
};

const DIP_LABEL: Record<DipKind, string> = {
  ketchup: 'Ketchup',
  garlicMayo: 'Mayo de ajo',
  bbq: 'Barbacoa',
  house: 'Salsa de la casa',
};

const DRINK_PARTS: Record<DrinkKind, string[]> = {
  cola: ['Cola', 'Hielo', '500 ml'],
  lemonLime: ['Lima-limón', 'Hielo', '500 ml'],
  orange: ['Naranja', 'Hielo', '500 ml'],
  water: ['Agua mineral', 'Sin gas', '500 ml'],
  lemonade: ['Limón exprimido', 'Menta', 'Jengibre'],
};

export function sceneIngredients(scene: Scene): string[] {
  switch (scene.kind) {
    case 'burger':
      return [];
    case 'combo':
      return [SIDE_LABEL[scene.side], DRINK_LABEL[scene.drink]];
    case 'fries':
      return [
        'Papas bastón con cáscara',
        ...(scene.side === 'cheesyFries'
          ? ['Cheddar fundido', 'Bacon crocante', 'Verdeo']
          : ['Sal marina']),
        scene.large ? 'Tamaño grande' : 'Tamaño mediano',
        ...scene.dips.map((d) => DIP_LABEL[d]),
      ];
    case 'rings':
      return ['Aros de cebolla', 'Rebozado de cerveza', ...scene.dips.map((d) => DIP_LABEL[d])];
    case 'drink':
      return DRINK_PARTS[scene.drink];
    case 'brownie':
      return ['Brownie tibio', 'Helado de crema americana'];
    case 'shake':
      return ['Helado de dulce de leche', 'Leche', 'Crema', 'Salsa de dulce de leche'];
  }
}

// ---------------------------------------------------------------------
// "Caos" de la versión explotada: cada capa se corre, gira y escala un poco,
// como un producto explotado de foto publicitaria. Es determinístico (hash
// del id): la misma capa queda siempre igual y no salta al re-renderizar.
// ---------------------------------------------------------------------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Número estable entre 0 y 1 a partir de un hash y una "sal".
const unit = (h: number, salt: number) =>
  (Math.imul(h ^ (salt * 2654435761), 2246822519) >>> 0) / 4294967296;

export interface Jitter {
  dx: number;
  dy: number;
  /** Grados. */
  rot: number;
  scale: number;
}

export function layerJitter(id: string): Jitter {
  const h = hash(id);
  const bottom = id === 'bun-bottom';
  const bun = id.startsWith('bun');
  // Moderado: se tiene que seguir leyendo 'una hamburguesa desarmada'.
  const maxRot = bottom ? 1.5 : bun ? 3 : 5;
  return {
    dx: (unit(h, 1) - 0.5) * (bottom ? 4 : bun ? 8 : 16),
    dy: (unit(h, 2) - 0.5) * 4,
    rot: (unit(h, 3) - 0.5) * 2 * maxRot,
    scale: 0.94 + unit(h, 4) * 0.12,
  };
}
