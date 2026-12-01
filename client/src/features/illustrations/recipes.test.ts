import { describe, expect, it } from 'vitest';
import {
  applyChoices,
  burgerLayers,
  layerJitter,
  sceneFor,
  sceneIngredients,
  stackLayout,
  type Scene,
} from './recipes';

const burgerOf = (scene: Scene) => {
  if (scene.kind !== 'burger' && scene.kind !== 'combo') throw new Error('no es hamburguesa');
  return scene.burger;
};

const kinds = (scene: Scene) =>
  scene.kind === 'burger' || scene.kind === 'combo'
    ? burgerLayers(scene.burger).map((l) => l.kind)
    : [];

describe('sceneFor', () => {
  it('reconoce las hamburguesas del seed por slug', () => {
    expect(kinds(sceneFor({ slug: 'clasica', name: 'Clásica' }))).toEqual([
      'bunTop',
      'sauce',
      'onion',
      'pickles',
      'cheddar',
      'patty',
      'bunBottom',
    ]);
    const triple = kinds(sceneFor({ slug: 'triple-smash', name: 'Triple Smash' }));
    expect(triple.filter((k) => k === 'patty')).toHaveLength(3);
    expect(triple.filter((k) => k === 'cheddar')).toHaveLength(3);
  });

  it('combos: la hamburguesa base + papas + gaseosa por defecto', () => {
    const scene = sceneFor({
      slug: 'combo-bacon-crispy',
      name: 'Combo Bacon Crispy',
      type: 'combo',
    });
    expect(scene).toMatchObject({ kind: 'combo', side: 'fries', drink: 'cola' });
    expect(kinds(scene)).toContain('bacon');
  });

  it('el resto del menú', () => {
    expect(sceneFor({ slug: 'papas-cheddar-bacon', name: 'Papas cheddar y bacon' })).toMatchObject({
      kind: 'fries',
      side: 'cheesyFries',
    });
    expect(sceneFor({ slug: 'aros-de-cebolla', name: 'Aros de cebolla' }).kind).toBe('rings');
    expect(sceneFor({ slug: 'agua', name: 'Agua sin gas 500 ml' })).toMatchObject({
      kind: 'drink',
      drink: 'water',
    });
    expect(sceneFor({ slug: 'limonada', name: 'Limonada de la casa' })).toMatchObject({
      drink: 'lemonade',
    });
    expect(sceneFor({ slug: 'milkshake-ddl', name: 'Milkshake de dulce de leche' }).kind).toBe(
      'shake',
    );
    expect(sceneFor({ slug: 'brownie', name: 'Brownie con helado' }).kind).toBe('brownie');
  });

  it('productos nuevos del admin se infieren por el nombre', () => {
    const doble = sceneFor({ slug: 'doble-pollo', name: 'Doble Pollo' });
    expect(kinds(doble)).toContain('chicken');
    expect(sceneFor({ slug: 'la-gigante', name: 'La Gigante' }).kind).toBe('burger');
  });
});

describe('applyChoices', () => {
  const clasica = sceneFor({ slug: 'clasica', name: 'Clásica' });

  it('extras con cantidad: cheddar x2 son dos fetas, bacon y medallón extra', () => {
    const scene = applyChoices(clasica, [
      { name: 'Cheddar extra', quantity: 2 },
      { name: 'Bacon', quantity: 1 },
      { name: 'Medallón extra', quantity: 1 },
      { name: 'Jalapeños', quantity: 1 },
    ]);
    const k = kinds(scene);
    expect(k.filter((x) => x === 'cheddar')).toHaveLength(4); // 2 extra + 1 por medallón
    expect(k.filter((x) => x === 'patty')).toHaveLength(2);
    expect(k).toContain('bacon');
    expect(k).toContain('jalapenos');
  });

  it('"sin X" saca la capa y el pan sin TACC cambia los dos panes', () => {
    const scene = applyChoices(clasica, [
      { name: 'Sin cebolla', quantity: 1 },
      { name: 'Sin pepinos', quantity: 1 },
      { name: 'Sin salsa de la casa', quantity: 1 },
      { name: 'Pan sin TACC', quantity: 1 },
    ]);
    expect(kinds(scene)).toEqual(['bunTopGf', 'cheddar', 'patty', 'bunBottomGf']);
  });

  it('las capas tienen ids estables (para animar solo la que cambia)', () => {
    const before = burgerLayers(burgerOf(clasica)).map((l) => l.id);
    const withBacon = applyChoices(clasica, [{ name: 'Bacon', quantity: 1 }]);
    const after = kinds(withBacon).length;
    expect(after).toBe(before.length + 1);
    expect(
      burgerLayers(burgerOf(withBacon))
        .map((l) => l.id)
        .filter((id) => !before.includes(id)),
    ).toEqual(['bacon-0']);
  });

  it('combo: acompañamiento y bebida elegidos', () => {
    const combo = sceneFor({ slug: 'combo-clasica', name: 'Combo Clásica', type: 'combo' });
    expect(
      applyChoices(combo, [
        { name: 'Aros de cebolla', quantity: 1 },
        { name: 'Limonada de la casa', quantity: 1 },
      ]),
    ).toMatchObject({ side: 'rings', drink: 'lemonade' });
  });

  it('papas grandes con dips y gaseosa de naranja', () => {
    const papas = sceneFor({ slug: 'papas-clasicas', name: 'Papas clásicas' });
    expect(
      applyChoices(papas, [
        { name: 'Grande', quantity: 1 },
        { name: 'Ketchup', quantity: 1 },
        { name: 'Barbacoa', quantity: 1 },
      ]),
    ).toMatchObject({ large: true, dips: ['ketchup', 'bbq'] });
    const gaseosa = sceneFor({ slug: 'gaseosa', name: 'Gaseosa 500 ml' });
    expect(applyChoices(gaseosa, [{ name: 'Naranja', quantity: 1 }])).toMatchObject({
      drink: 'orange',
    });
  });
});

describe('stackLayout', () => {
  it('explotada reparte el espacio libre entre capas', () => {
    const layers = burgerLayers(burgerOf(sceneFor({ slug: 'clasica', name: 'x' })));
    const assembled = stackLayout(layers, 'assembled');
    const total = layers.reduce((sum, l) => sum + l.height, 0);
    const available = total + layers.length * 8;
    const exploded = stackLayout(layers, 'exploded', available);
    expect(exploded.height).toBeGreaterThan(assembled.height);
    expect(exploded.height).toBeLessThanOrEqual(available + 1e-6); // tolerancia de punto flotante
    // Armada: las caras se solapan, queda a la vista solo el grosor de cada capa.
    expect(assembled.height).toBeLessThan(total);
    expect(exploded.ys[0]).toBe(0);
  });
});

describe('sceneIngredients', () => {
  it('etiquetas para lo que no es hamburguesa', () => {
    const papas = applyChoices(sceneFor({ slug: 'papas-cheddar-bacon', name: 'x' }), [
      { name: 'Mayo de ajo', quantity: 1 },
    ]);
    expect(sceneIngredients(papas)).toEqual([
      'Papas bastón con cáscara',
      'Cheddar fundido',
      'Bacon crocante',
      'Verdeo',
      'Tamaño mediano',
      'Mayo de ajo',
    ]);
    expect(sceneIngredients(sceneFor({ slug: 'limonada', name: 'x' }))).toContain('Menta');
    expect(sceneIngredients(sceneFor({ slug: 'clasica', name: 'x' }))).toEqual([]);
  });
});

describe('layerJitter', () => {
  it('es determinístico y acotado (caótico pero prolijo)', () => {
    const ids = ['bun-top', 'sauce', 'cheese-0', 'protein-0', 'bacon-0', 'bacon-1', 'bun-bottom'];
    for (const id of ids) {
      const j = layerJitter(id);
      expect(layerJitter(id)).toEqual(j);
      expect(Math.abs(j.rot)).toBeLessThanOrEqual(5);
      expect(Math.abs(j.dx)).toBeLessThanOrEqual(8);
      expect(j.scale).toBeGreaterThanOrEqual(0.94);
      expect(j.scale).toBeLessThanOrEqual(1.06);
    }
    expect(Math.abs(layerJitter('bun-bottom').rot)).toBeLessThanOrEqual(1.5);
    expect(layerJitter('bacon-0')).not.toEqual(layerJitter('bacon-1'));
  });
});
