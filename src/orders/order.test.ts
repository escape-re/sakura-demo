// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { ORDER_ADDITIONS, findOrderAddition } from '../additions';
import { addMenuLine, type CartState } from '../cart/cart';
import { menuItems } from '../menu';
import { appendDemoOrder, buildOrderLines, changeOrderStatus } from './order';
import type { NewOrderInput, OrdersState } from './types';

function menuItem(name: string): (typeof menuItems)[number] {
  const item = menuItems.find((candidate) => candidate.name === name);

  if (item === undefined) {
    throw new Error(`Menu item "${name}" is missing from the snapshot.`);
  }

  return item;
}

const chuka = menuItem('Чука салат');
const set1 = menuItem('Сет №1');

const EMPTY_STATE: OrdersState = { orders: [], lastNumber: 1041 };

function newOrderInput(patch: Partial<NewOrderInput> = {}): NewOrderInput {
  return {
    lines: [
      {
        id: chuka.id,
        kind: 'menu',
        name: chuka.name,
        price: chuka.price,
        quantity: 2,
      },
    ],
    subtotal: chuka.price * 2,
    deliveryCost: 50,
    total: chuka.price * 2 + 50,
    fulfillment: 'delivery',
    zone: { id: 'center', label: 'Центр', surcharge: 50 },
    address: 'ул. Ленина, 1',
    contacts: { name: 'Анна', phone: '+79064032868' },
    comment: 'Позвонить заранее',
    paymentMethod: 'cash',
    paymentStatus: 'pending',
    createdAt: new Date('2026-11-27T19:11:00.000Z'),
    ...patch,
  };
}

describe('buildOrderLines', () => {
  it('snapshots menu items and additions with names and prices at order time', () => {
    const cart: CartState = {
      menuLines: [
        { id: chuka.id, quantity: 2 },
        { id: set1.id, quantity: 1 },
      ],
      additionLines: [
        { id: 'sauce-cheese', quantity: 1 },
        { id: 'wasabi', quantity: 3 },
      ],
    };

    const lines = buildOrderLines(cart, menuItems, ORDER_ADDITIONS);

    expect(lines).toEqual([
      { id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 2 },
      { id: set1.id, kind: 'menu', name: set1.name, price: set1.price, quantity: 1 },
      {
        id: 'sauce-cheese',
        kind: 'addition',
        name: findOrderAddition('sauce-cheese')?.name ?? '',
        price: 50,
        quantity: 1,
      },
      { id: 'wasabi', kind: 'addition', name: 'Васаби', price: 20, quantity: 3 },
    ]);
  });

  it('skips ids that are no longer in the catalog', () => {
    const cart: CartState = {
      menuLines: [{ id: 'retired-item', quantity: 1 }],
      additionLines: [{ id: 'retired-addon', quantity: 1 }],
    };

    expect(buildOrderLines(cart, menuItems, ORDER_ADDITIONS)).toEqual([]);
  });

  it('is a snapshot: changing the cart afterwards does not change the lines', () => {
    const cart: CartState = { menuLines: [{ id: chuka.id, quantity: 1 }], additionLines: [] };
    const lines = buildOrderLines(cart, menuItems, ORDER_ADDITIONS);

    const nextCart = addMenuLine(cart, set1.id, 1);

    expect(lines).toEqual([
      { id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 1 },
    ]);
    expect(nextCart.menuLines).toHaveLength(2);
  });
});

describe('appendDemoOrder', () => {
  it('creates the first demo order as D-1042 with a new status and history entry', () => {
    const { order, state } = appendDemoOrder(EMPTY_STATE, newOrderInput());

    expect(order.number).toBe('D-1042');
    expect(order.createdAt).toBe('2026-11-27T19:11:00.000Z');
    expect(order.status).toBe('new');
    expect(order.statusHistory).toEqual([
      { status: 'new', at: '2026-11-27T19:11:00.000Z' },
    ]);
    expect(order.payment).toEqual({ method: 'cash', status: 'pending' });
    expect(order.fulfillment).toBe('delivery');
    expect(order.zone).toEqual({ id: 'center', label: 'Центр', surcharge: 50 });
    expect(order.subtotal).toBe(chuka.price * 2);
    expect(order.deliveryCost).toBe(50);
    expect(order.total).toBe(chuka.price * 2 + 50);
    expect(state.lastNumber).toBe(1042);
    expect(state.orders).toEqual([order]);
  });

  it('numbers the next order D-1043 and keeps earlier orders', () => {
    const first = appendDemoOrder(EMPTY_STATE, newOrderInput());
    const second = appendDemoOrder(first.state, newOrderInput());

    expect(second.order.number).toBe('D-1043');
    expect(second.state.lastNumber).toBe(1043);
    expect(second.state.orders.map((order) => order.number)).toEqual(['D-1042', 'D-1043']);
  });

  it('keeps a pickup order without zone and address', () => {
    const { order } = appendDemoOrder(
      EMPTY_STATE,
      newOrderInput({ fulfillment: 'pickup', zone: null, address: null, deliveryCost: 0 }),
    );

    expect(order.fulfillment).toBe('pickup');
    expect(order.zone).toBeNull();
    expect(order.address).toBeNull();
    expect(order.deliveryCost).toBe(0);
  });

  it('does not mutate the previous state', () => {
    const previous: OrdersState = { ...EMPTY_STATE, orders: [] };

    appendDemoOrder(previous, newOrderInput());

    expect(previous.orders).toEqual([]);
    expect(previous.lastNumber).toBe(1041);
  });
});

describe('changeOrderStatus', () => {
  it('applies an allowed transition and appends a timestamped history entry', () => {
    const { order, state } = appendDemoOrder(EMPTY_STATE, newOrderInput());
    const at = new Date('2026-11-27T19:20:00.000Z');

    const next = changeOrderStatus(state, order.number, 'accepted', at);
    const updated = next?.orders[0];

    expect(updated?.status).toBe('accepted');
    expect(updated?.statusHistory).toEqual([
      { status: 'new', at: '2026-11-27T19:11:00.000Z' },
      { status: 'accepted', at: '2026-11-27T19:20:00.000Z' },
    ]);
    expect(state.orders[0]?.status).toBe('new');
  });

  it('refuses a transition the lifecycle does not allow and an unknown number', () => {
    const { state } = appendDemoOrder(EMPTY_STATE, newOrderInput());
    const at = new Date('2026-11-27T19:20:00.000Z');

    expect(changeOrderStatus(state, 'D-1042', 'cooking', at)).toBeNull();
    expect(changeOrderStatus(state, 'D-9999', 'accepted', at)).toBeNull();
    expect(state.orders[0]?.statusHistory).toHaveLength(1);
  });

  it('allows ready only for pickup and delivering only for delivery', () => {
    const at = new Date('2026-11-27T19:20:00.000Z');
    const delivery = appendDemoOrder(EMPTY_STATE, newOrderInput());
    const pickup = appendDemoOrder(
      EMPTY_STATE,
      newOrderInput({ fulfillment: 'pickup', zone: null, address: null, deliveryCost: 0 }),
    );

    expect(changeOrderStatus(delivery.state, 'D-1042', 'ready', at)).toBeNull();
    expect(changeOrderStatus(pickup.state, 'D-1042', 'delivering', at)).toBeNull();
    expect(changeOrderStatus(pickup.state, 'D-1042', 'accepted', at)?.orders[0]?.status).toBe(
      'accepted',
    );
  });
});
