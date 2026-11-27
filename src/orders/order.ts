/**
 * Pure demo order creation and lifecycle changes: turns the cart into an
 * immutable line snapshot, assigns the next sequential number and applies
 * status transitions. Storage is a separate module.
 */

import type { OrderAddition } from '../additions';
import type { CartState } from '../cart/cart';
import { formatOrderNumber, nextOrderSequence } from '../lib/order-number';
import { canTransition, type OrderStatus } from '../lib/order-status';
import type { MenuItem } from '../menu/types';
import type { DemoOrder, NewOrderInput, OrderLineSnapshot, OrdersState } from './types';

/** A line snapshot plus the amount shown next to it. */
export interface OrderLineRow extends OrderLineSnapshot {
  readonly amount: number;
}

/**
 * Snapshots current cart lines with the names and prices that are valid now.
 * Unknown ids are skipped: a stale cart never blocks order creation.
 */
export function buildOrderLines(
  cart: CartState,
  menuItems: readonly MenuItem[],
  additions: readonly OrderAddition[],
): OrderLineSnapshot[] {
  const menuById = new Map(menuItems.map((item) => [item.id, item]));
  const additionById = new Map(additions.map((addition) => [addition.id, addition]));

  const menuLines = cart.menuLines.flatMap<OrderLineSnapshot>((line) => {
    const item = menuById.get(line.id);

    return item === undefined
      ? []
      : [
          {
            id: item.id,
            kind: 'menu' as const,
            name: item.name,
            price: item.price,
            quantity: line.quantity,
          },
        ];
  });

  const additionLines = cart.additionLines.flatMap<OrderLineSnapshot>((line) => {
    const addition = additionById.get(line.id);

    return addition === undefined
      ? []
      : [
          {
            id: addition.id,
            kind: 'addition' as const,
            name: addition.name,
            price: addition.price,
            quantity: line.quantity,
          },
        ];
  });

  return [...menuLines, ...additionLines];
}

/** The only place that multiplies a line price by its quantity for display. */
export function orderLineRows(lines: readonly OrderLineSnapshot[]): OrderLineRow[] {
  return lines.map((line) => ({ ...line, amount: line.price * line.quantity }));
}

/**
 * Creates the next demo order and returns the new persisted state.
 * The first order is `D-1042`; the counter only ever grows.
 */
export function appendDemoOrder(
  state: OrdersState,
  input: NewOrderInput,
): { readonly state: OrdersState; readonly order: DemoOrder } {
  const sequence = nextOrderSequence(state.lastNumber);
  const createdAt = input.createdAt.toISOString();
  const order: DemoOrder = {
    number: formatOrderNumber(sequence),
    createdAt,
    lines: input.lines.map((line) => ({ ...line })),
    subtotal: input.subtotal,
    deliveryCost: input.deliveryCost,
    total: input.total,
    fulfillment: input.fulfillment,
    zone: input.zone === null ? null : { ...input.zone },
    address: input.address,
    contacts: { ...input.contacts },
    comment: input.comment,
    payment: { method: input.paymentMethod, status: input.paymentStatus },
    status: 'new',
    statusHistory: [{ status: 'new', at: createdAt }],
  };

  return {
    order,
    state: { orders: [...state.orders, order], lastNumber: sequence },
  };
}

/**
 * Applies a lifecycle transition to one demo order and appends the history
 * entry with the supplied time. Returns `null` when the order is unknown or
 * the transition is not allowed for its fulfillment method, so callers never
 * need to duplicate the transition table.
 */
export function changeOrderStatus(
  state: OrdersState,
  number: string,
  next: OrderStatus,
  at: Date,
): OrdersState | null {
  const order = state.orders.find((candidate) => candidate.number === number);

  if (order === undefined || !canTransition(order.status, next, order.fulfillment)) {
    return null;
  }

  const updated: DemoOrder = {
    ...order,
    status: next,
    statusHistory: [...order.statusHistory, { status: next, at: at.toISOString() }],
  };

  return {
    ...state,
    orders: state.orders.map((candidate) => (candidate.number === number ? updated : candidate)),
  };
}
