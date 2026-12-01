import {
  normalize,
  sceneFor,
  type BurgerSpec,
  type IllustratedProduct,
} from '@/features/illustrations/recipes';

// "Quitar ingredientes" es un grupo compartido por todas las hamburguesas y
// combos (seed). En cada producto solo tiene sentido ofrecer "Sin X" si su
// receta lleva X: la Bacon Crispy no lleva tomate, así que no muestra "Sin tomate".
// La receta sale del mismo modelo que dibuja las ilustraciones.
// Ante la duda (opción o producto que no reconocemos) se muestra: mejor de
// más que esconderle algo al cliente. El back acepta cualquier opción del grupo.
const RULES: [matches: (n: string) => boolean, has: (b: BurgerSpec) => boolean][] = [
  [(n) => n === 'sin cebolla', (b) => b.onion || b.crispyOnion],
  [(n) => n === 'sin pepinos', (b) => b.pickles],
  [(n) => n === 'sin tomate', (b) => b.tomato],
  [(n) => n === 'sin lechuga', (b) => b.lettuce || b.arugula],
  [(n) => n === 'sin salsa de la casa', (b) => b.sauce === 'house'],
  [(n) => n.startsWith('sin salsa'), (b) => b.sauce !== null],
  [(n) => n === 'sin cheddar', (b) => b.cheese === 'cheddar'],
];

export function removalApplies(product: IllustratedProduct, modifierName: string): boolean {
  const n = normalize(modifierName);
  if (!n.startsWith('sin ') || n.includes('sin tacc') || n.includes('sin gas')) return true;
  const scene = sceneFor(product);
  if (scene.kind !== 'burger' && scene.kind !== 'combo') return true;
  const rule = RULES.find(([matches]) => matches(n));
  return rule ? rule[1](scene.burger) : true;
}
