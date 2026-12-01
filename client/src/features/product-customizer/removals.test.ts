import { describe, expect, it } from 'vitest';
import { removalApplies } from './removals';

const product = (slug: string, name = slug, type: 'simple' | 'combo' = 'simple') => ({
  slug,
  name,
  type,
});

describe('removalApplies', () => {
  it('solo ofrece "Sin X" si la receta lleva X', () => {
    const bacon = product('bacon-crispy', 'Bacon Crispy');
    expect(removalApplies(bacon, 'Sin tomate')).toBe(false);
    expect(removalApplies(bacon, 'Sin lechuga')).toBe(false);
    expect(removalApplies(bacon, 'Sin cheddar')).toBe(true);
  });

  it('"Sin salsa de la casa" solo si la salsa es la de la casa', () => {
    expect(removalApplies(product('doble-cheddar'), 'Sin salsa de la casa')).toBe(true);
    expect(removalApplies(product('bacon-crispy'), 'Sin salsa de la casa')).toBe(false);
  });

  it('en combos usa la receta de su hamburguesa', () => {
    expect(
      removalApplies(product('combo-bacon-crispy', 'Combo Bacon Crispy', 'combo'), 'Sin tomate'),
    ).toBe(false);
  });

  it('no esconde lo que no es una opción de quitar', () => {
    expect(removalApplies(product('bacon-crispy'), 'Pan sin TACC')).toBe(true);
    expect(removalApplies(product('bacon-crispy'), 'Cheddar extra')).toBe(true);
    expect(removalApplies(product('agua'), 'Agua sin gas 500 ml')).toBe(true);
  });

  it('ante una opción desconocida, la muestra', () => {
    expect(removalApplies(product('bacon-crispy'), 'Sin pan')).toBe(true);
  });
});
