// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  EMPTY_CART,
  addAdditionLine,
  addMenuLine,
  countMenuItems,
  isCartEmpty,
  removeAdditionLine,
  removeMenuLine,
  setAdditionLineQuantity,
  setMenuLineQuantity,
  type CartState,
} from './cart';

function withMenuLine(id: string, quantity: number): CartState {
  return { menuLines: [{ id, quantity }], additionLines: [] };
}

describe('adding menu items', () => {
  it('adds a new line and increments a repeated add', () => {
    const once = addMenuLine(EMPTY_CART, 'sushi-chuka-salad', 1);
    const twice = addMenuLine(once, 'sushi-chuka-salad', 1);

    expect(once.menuLines).toEqual([{ id: 'sushi-chuka-salad', quantity: 1 }]);
    expect(twice.menuLines).toEqual([{ id: 'sushi-chuka-salad', quantity: 2 }]);
  });

  it('caps a line at 99 units', () => {
    const capped = addMenuLine(withMenuLine('sushi-chuka-salad', 98), 'sushi-chuka-salad', 5);

    expect(capped.menuLines).toEqual([{ id: 'sushi-chuka-salad', quantity: 99 }]);
  });

  it('keeps different menu items as separate lines', () => {
    const cart = addMenuLine(addMenuLine(EMPTY_CART, 'a'), 'b');

    expect(cart.menuLines).toEqual([
      { id: 'a', quantity: 1 },
      { id: 'b', quantity: 1 },
    ]);
  });
});

describe('changing quantities', () => {
  it('sets a line quantity and removes the row at zero', () => {
    const cart = setMenuLineQuantity(withMenuLine('a', 2), 'a', 5);
    expect(cart.menuLines).toEqual([{ id: 'a', quantity: 5 }]);

    expect(setMenuLineQuantity(cart, 'a', 0).menuLines).toEqual([]);
  });

  it('caps a changed quantity at 99', () => {
    const cart = setMenuLineQuantity(withMenuLine('a', 2), 'a', 150);

    expect(cart.menuLines).toEqual([{ id: 'a', quantity: 99 }]);
  });

  it('removes a line explicitly', () => {
    const cart = removeMenuLine(withMenuLine('a', 4), 'a');

    expect(cart.menuLines).toEqual([]);
  });
});

describe('order additions', () => {
  it('adds and increments additions without capping them by menu counting', () => {
    const once = addAdditionLine(EMPTY_CART, 'sauce-cheese', 1);
    const twice = addAdditionLine(once, 'sauce-cheese', 1);

    expect(twice.additionLines).toEqual([{ id: 'sauce-cheese', quantity: 2 }]);
    expect(countMenuItems(twice)).toBe(0);
  });

  it('changes and removes addition quantities independently of menu lines', () => {
    const cart = addMenuLine(addAdditionLine(EMPTY_CART, 'ginger', 2), 'a');
    const changed = setAdditionLineQuantity(cart, 'ginger', 5);
    const removed = removeAdditionLine(changed, 'ginger');

    expect(changed.additionLines).toEqual([{ id: 'ginger', quantity: 5 }]);
    expect(changed.menuLines).toEqual([{ id: 'a', quantity: 1 }]);
    expect(removed.additionLines).toEqual([]);
    expect(setAdditionLineQuantity(cart, 'ginger', 0).additionLines).toEqual([]);
  });
});

describe('cart summary values', () => {
  it('counts only menu-item quantities in the header counter', () => {
    const cart: CartState = {
      menuLines: [
        { id: 'a', quantity: 2 },
        { id: 'b', quantity: 3 },
      ],
      additionLines: [{ id: 'sauce-cheese', quantity: 10 }],
    };

    expect(countMenuItems(cart)).toBe(5);
  });

  it('treats a cart as empty only when neither menu lines nor additions exist', () => {
    expect(isCartEmpty(EMPTY_CART)).toBe(true);
    expect(isCartEmpty(withMenuLine('a', 1))).toBe(false);
    expect(
      isCartEmpty({ menuLines: [], additionLines: [{ id: 'wasabi', quantity: 1 }] }),
    ).toBe(false);
  });
});
