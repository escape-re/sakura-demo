// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { ORDER_ADDITIONS, findOrderAddition } from './index';

describe('order additions', () => {
  it('lists the six additions from the spec with integer ruble prices', () => {
    expect(ORDER_ADDITIONS.map((addition) => [addition.name, addition.price])).toEqual([
      ['Соус сырный', 50],
      ['Соус спайси', 50],
      ['Соус терияки', 50],
      ['Имбирь', 30],
      ['Васаби', 20],
      ['Палочки', 10],
    ]);
  });

  it('gives every addition an independent id', () => {
    const ids = ORDER_ADDITIONS.map((addition) => addition.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9-]+$/u);
    }
  });

  it('finds an addition by id and returns null for an unknown one', () => {
    expect(findOrderAddition('sauce-cheese')?.name).toBe('Соус сырный');
    expect(findOrderAddition('unknown')).toBeNull();
  });
});
