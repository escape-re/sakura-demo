// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import type { StorageLike } from '../lib/storage';
import { formatOrderNumber, nextOrderSequence } from '../lib/order-number';
import { menuItems } from '../menu';
import { appendDemoOrder } from './order';
import {
  ORDERS_STORAGE_KEY,
  ORDERS_STORAGE_VERSION,
  parseOrdersJson,
  readOrders,
  serializeOrders,
  writeOrders,
} from './storage';
import type { NewOrderInput, OrdersState } from './types';

function menuItem(name: string): (typeof menuItems)[number] {
  const item = menuItems.find((candidate) => candidate.name === name);

  if (item === undefined) {
    throw new Error(`Menu item "${name}" is missing from the snapshot.`);
  }

  return item;
}

const chuka = menuItem('Чука салат');

function input(patch: Partial<NewOrderInput> = {}): NewOrderInput {
  return {
    lines: [{ id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 1 }],
    subtotal: chuka.price,
    deliveryCost: 0,
    total: chuka.price,
    fulfillment: 'pickup',
    address: null,
    contacts: { name: 'Анна', phone: '+79064032868' },
    comment: '',
    paymentMethod: 'cash',
    paymentStatus: 'pending',
    createdAt: new Date('2026-11-27T19:11:00.000Z'),
    ...patch,
  };
}

const EMPTY_STATE: OrdersState = { orders: [], lastNumber: 1041 };

function sampleState(): OrdersState {
  return appendDemoOrder(EMPTY_STATE, input()).state;
}

function record(patch: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...JSON.parse(serializeOrders(sampleState())), ...patch };
}

function payload(value: unknown): string {
  return JSON.stringify(value);
}

function createStorage(): StorageLike & { readonly values: Map<string, string> } {
  const values = new Map<string, string>();

  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

describe('orders storage key', () => {
  it('is versioned', () => {
    expect(ORDERS_STORAGE_KEY).toBe('sakura.orders.v1');
    expect(ORDERS_STORAGE_VERSION).toBe(1);
  });
});

describe('reading demo orders', () => {
  it('starts with an empty list and the initial counter', () => {
    expect(parseOrdersJson(null)).toEqual({ orders: [], lastNumber: 1041 });
  });

  it('round-trips an order through JSON', () => {
    const storage = createStorage();
    const state = sampleState();

    writeOrders(storage, state);

    expect(readOrders(storage)).toEqual(state);
  });

  it('restarts numbering at D-1042 after corrupted storage', () => {
    const state = parseOrdersJson('{broken');

    expect(state.orders).toEqual([]);
    expect(state.lastNumber).toBe(1041);
    expect(formatOrderNumber(nextOrderSequence(state.lastNumber))).toBe('D-1042');
  });

  it.each([
    ['corrupted JSON', '{not json'],
    ['an empty string', ''],
    ['null', null],
    ['a JSON primitive', '"orders"'],
    ['a missing version', payload({ orders: [], lastNumber: 1042 })],
    ['an unknown version', payload({ version: 99, orders: [], lastNumber: 1042 })],
  ])('falls back to the initial counter for %s', (_label, raw) => {
    expect(parseOrdersJson(raw)).toEqual({ orders: [], lastNumber: 1041 });
  });

  it('rebuilds the counter from the highest stored order when it is missing', () => {
    const first = appendDemoOrder(EMPTY_STATE, input()).state;
    const high = appendDemoOrder({ orders: [], lastNumber: 1044 }, input());

    const state = parseOrdersJson(
      payload(record({ lastNumber: undefined, orders: [first.orders[0], high.order] })),
    );

    expect(state.orders.map((order) => order.number)).toEqual(['D-1042', 'D-1045']);
    expect(state.lastNumber).toBe(1045);
  });

  it('keeps the counter above the highest existing order', () => {
    const first = appendDemoOrder(EMPTY_STATE, input()).state;
    const state = parseOrdersJson(payload(record({ lastNumber: 1042 })));

    expect(state.lastNumber).toBe(1042);
    expect(first.orders).toHaveLength(1);
  });

  it('reads a legacy order that still carries a zone snapshot', () => {
    const base = record();
    const orders = base.orders as Record<string, unknown>[];
    const legacy = {
      ...orders[0],
      zone: { id: 'center', label: 'Центр', surcharge: 50 },
    };

    const state = parseOrdersJson(payload({ version: 1, lastNumber: 1042, orders: [legacy] }));

    expect(state.orders).toHaveLength(1);
    expect(state.orders[0]?.zone).toEqual({ id: 'center', label: 'Центр', surcharge: 50 });
  });

  it('writes new orders without a zone field', () => {
    const stored = JSON.parse(serializeOrders(sampleState())) as {
      orders: Record<string, unknown>[];
    };

    expect(stored.orders[0]).not.toHaveProperty('zone');
  });

  it('clears the whole list and restarts numbering when one stored order is corrupted', () => {
    const base = record();
    const orders = base.orders as Record<string, unknown>[];
    const broken = { ...orders[0], status: 'teleported' };

    const state = parseOrdersJson(
      payload({ version: 1, lastNumber: 1042, orders: [orders[0], broken] }),
    );

    expect(state).toEqual({ orders: [], lastNumber: 1041 });
  });

  it.each([
    ['mangled lines', { lines: [{ id: 'x' }] }],
    ['empty lines', { lines: [] }],
    ['a delivery order without an address', { fulfillment: 'delivery', address: null }],
    [
      'a malformed legacy zone',
      { zone: { id: 'center', label: 'Центр', surcharge: -50 } },
    ],
  ])('clears the list when an order has %s', (_label, patch) => {
    const base = record();
    const orders = base.orders as Record<string, unknown>[];
    const broken = { ...orders[0], ...patch };

    expect(parseOrdersJson(payload({ version: 1, lastNumber: 1042, orders: [broken] }))).toEqual({
      orders: [],
      lastNumber: 1041,
    });
  });

  it('clears the list when the orders field is not an array', () => {
    expect(parseOrdersJson(payload({ version: 1, lastNumber: 1042, orders: {} }))).toEqual({
      orders: [],
      lastNumber: 1041,
    });
  });
});

describe('order counter persistence', () => {
  it('survives deletion of the newest order', () => {
    const storage = createStorage();
    const first = appendDemoOrder(EMPTY_STATE, input()).state;
    const second = appendDemoOrder(first, input()).state;
    const afterDeletion: OrdersState = { orders: first.orders, lastNumber: second.lastNumber };

    writeOrders(storage, afterDeletion);
    const restored = readOrders(storage);

    expect(restored.orders).toHaveLength(1);
    expect(restored.lastNumber).toBe(1043);
    expect(formatOrderNumber(nextOrderSequence(restored.lastNumber))).toBe('D-1044');
  });

  it('keeps the next number sequential across writes and reads', () => {
    const storage = createStorage();
    const first = appendDemoOrder(readOrders(storage), input());

    writeOrders(storage, first.state);

    const second = appendDemoOrder(readOrders(storage), input());

    expect(second.order.number).toBe('D-1043');
  });
});

describe('unavailable storage', () => {
  it('reads an empty list when storage is missing', () => {
    expect(readOrders(null)).toEqual({ orders: [], lastNumber: 1041 });
  });

  it('does not throw when reading or writing fails', () => {
    const storage: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
    };

    expect(readOrders(storage)).toEqual({ orders: [], lastNumber: 1041 });
    expect(() => writeOrders(storage, sampleState())).not.toThrow();
    expect(() => writeOrders(null, sampleState())).not.toThrow();
  });
});
