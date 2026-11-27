// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import type { CartCatalog, StorageLike } from './storage';
import {
  CART_STORAGE_KEY,
  parseCartJson,
  readCart,
  serializeCart,
  writeCart,
} from './storage';

const catalog: CartCatalog = {
  menuItemIds: new Set(['sushi-chuka-salad', 'sets-set-1']),
  additionIds: new Set(['sauce-cheese', 'wasabi']),
};

function createStorage(): StorageLike & { readonly values: Map<string, string> } {
  const values = new Map<string, string>();

  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

function payload(value: unknown): string {
  return JSON.stringify(value);
}

describe('cart storage key', () => {
  it('is versioned', () => {
    expect(CART_STORAGE_KEY).toBe('sakura.cart.v1');
  });
});

describe('serializing the cart', () => {
  it('round-trips menu lines and additions through JSON', () => {
    const cart = {
      menuLines: [{ id: 'sushi-chuka-salad', quantity: 2 }],
      additionLines: [{ id: 'sauce-cheese', quantity: 1 }],
    };
    const storage = createStorage();

    writeCart(storage, cart);

    expect(readCart(storage, catalog)).toEqual(cart);
    expect(JSON.parse(serializeCart(cart))).toMatchObject({
      version: 1,
      menuLines: [{ id: 'sushi-chuka-salad', quantity: 2 }],
      additionLines: [{ id: 'sauce-cheese', quantity: 1 }],
    });
  });
});

describe('reading damaged or foreign data', () => {
  it.each([
    ['corrupted JSON', '{not json'],
    ['an empty string', ''],
    ['null', null],
    ['a JSON primitive', '"cart"'],
    ['a missing version', payload({ menuLines: [] })],
    ['an unknown version', payload({ version: 99, menuLines: [{ id: 'sushi-chuka-salad', quantity: 1 }] })],
  ])('falls back to an empty cart for %s', (_label, raw) => {
    expect(parseCartJson(raw, catalog)).toEqual({ menuLines: [], additionLines: [] });
  });

  it('drops unknown menu-item and addition ids but keeps known ones', () => {
    const raw = payload({
      version: 1,
      menuLines: [
        { id: 'sushi-chuka-salad', quantity: 2 },
        { id: 'menu-item-from-an-old-snapshot', quantity: 1 },
      ],
      additionLines: [
        { id: 'wasabi', quantity: 1 },
        { id: 'unknown-addon', quantity: 3 },
      ],
    });

    expect(parseCartJson(raw, catalog)).toEqual({
      menuLines: [{ id: 'sushi-chuka-salad', quantity: 2 }],
      additionLines: [{ id: 'wasabi', quantity: 1 }],
    });
  });

  it('trims invalid quantities instead of crashing', () => {
    const raw = payload({
      version: 1,
      menuLines: [
        { id: 'sushi-chuka-salad', quantity: 2.5 },
        { id: 'sets-set-1', quantity: 150 },
        { id: 'sushi-chuka-salad', quantity: 0 },
        { id: 'sets-set-1', quantity: -3 },
        { id: 'sushi-chuka-salad', quantity: '2' },
        { id: 'sets-set-1' },
      ],
      additionLines: [{ id: 'sauce-cheese', quantity: Number.POSITIVE_INFINITY }],
    });

    expect(parseCartJson(raw, catalog)).toEqual({
      menuLines: [{ id: 'sets-set-1', quantity: 99 }],
      additionLines: [],
    });
  });

  it('replaces a non-array line list with an empty one', () => {
    const raw = payload({ version: 1, menuLines: 'nope', additionLines: { id: 'wasabi' } });

    expect(parseCartJson(raw, catalog)).toEqual({ menuLines: [], additionLines: [] });
  });
});

describe('unavailable or failing storage', () => {
  it('reads an empty cart when storage is missing', () => {
    expect(readCart(null, catalog)).toEqual({ menuLines: [], additionLines: [] });
  });

  it('does not throw when reading storage fails', () => {
    const storage: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(),
    };

    expect(readCart(storage, catalog)).toEqual({ menuLines: [], additionLines: [] });
  });

  it('does not throw when writing storage fails', () => {
    const storage: StorageLike = {
      getItem: vi.fn(),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
    };

    expect(() =>
      writeCart(storage, {
        menuLines: [{ id: 'sushi-chuka-salad', quantity: 1 }],
        additionLines: [],
      }),
    ).not.toThrow();
  });

  it('writes nothing when storage is missing', () => {
    expect(() =>
      writeCart(null, { menuLines: [{ id: 'sushi-chuka-salad', quantity: 1 }], additionLines: [] }),
    ).not.toThrow();
  });
});
