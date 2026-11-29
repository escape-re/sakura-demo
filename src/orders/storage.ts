/**
 * Versioned demo-order persistence in `localStorage`.
 *
 * The stored value holds the orders and the numbering counter in one entry.
 * Reading never throws. Corrupted storage — unparseable JSON, an unknown
 * version, a non-array order list or a single malformed order — clears the
 * whole list and restarts numbering at D-1042, as the spec requires; a missing
 * counter is rebuilt from the surviving order numbers. Writing ignores storage
 * failures.
 */

import type { PaymentMethod } from '../lib/checkout';
import {
  INITIAL_ORDER_SEQUENCE,
  parseOrderSequence,
  resolveLastSequence,
} from '../lib/order-number';
import {
  ORDER_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from '../lib/order-status';
import type { StorageLike } from '../lib/storage';
import {
  isNonNegativeInteger,
  isRecord,
  parseOrderContacts,
  parseOrderLine,
  parseOrderZone,
} from './snapshot';
import type { DemoOrder, OrderStatusEntry, OrdersState } from './types';

export const ORDERS_STORAGE_KEY = 'sakura.orders.v1';
export const ORDERS_STORAGE_VERSION = 1;

const PAYMENT_METHODS: readonly PaymentMethod[] = ['cash', 'online'];
const PAYMENT_STATUSES: readonly PaymentStatus[] = ['pending', 'paid'];

export const EMPTY_ORDERS_STATE: OrdersState = {
  orders: [],
  lastNumber: INITIAL_ORDER_SEQUENCE,
};

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime());
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

function isPaymentStatus(value: unknown): value is PaymentStatus {
  return typeof value === 'string' && (PAYMENT_STATUSES as readonly string[]).includes(value);
}

function parseStatusHistory(value: unknown): OrderStatusEntry[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const history: OrderStatusEntry[] = [];
  for (const entry of value) {
    if (!isRecord(entry) || !isOrderStatus(entry.status) || !isDateString(entry.at)) {
      return null;
    }
    history.push({ status: entry.status, at: entry.at });
  }

  return history;
}

function parseOrder(value: unknown): DemoOrder | null {
  if (!isRecord(value)) {
    return null;
  }

  if (typeof value.number !== 'string' || parseOrderSequence(value.number) === null) {
    return null;
  }
  if (!isDateString(value.createdAt)) {
    return null;
  }
  if (
    !isNonNegativeInteger(value.subtotal) ||
    !isNonNegativeInteger(value.deliveryCost) ||
    !isNonNegativeInteger(value.total)
  ) {
    return null;
  }
  if (
    (value.fulfillment !== 'delivery' && value.fulfillment !== 'pickup') ||
    !isOrderStatus(value.status)
  ) {
    return null;
  }

  // A missing zone is a new order; a present one must still be a valid legacy snapshot.
  const zone = value.zone === undefined ? undefined : parseOrderZone(value.zone);
  if (value.zone !== undefined && zone === undefined) {
    return null;
  }

  if (value.address !== null && typeof value.address !== 'string') {
    return null;
  }
  if (
    value.fulfillment === 'delivery' &&
    (typeof value.address !== 'string' || value.address.trim() === '')
  ) {
    return null;
  }
  if (typeof value.comment !== 'string') {
    return null;
  }

  const contacts = parseOrderContacts(value.contacts);
  if (contacts === null) {
    return null;
  }

  const payment = value.payment;
  if (
    !isRecord(payment) ||
    !isPaymentMethod(payment.method) ||
    !isPaymentStatus(payment.status)
  ) {
    return null;
  }

  if (!Array.isArray(value.lines) || value.lines.length === 0) {
    return null;
  }
  const lines = value.lines.flatMap((entry) => {
    const line = parseOrderLine(entry);

    return line === null ? [] : [line];
  });
  if (lines.length !== value.lines.length) {
    return null;
  }

  const statusHistory = parseStatusHistory(value.statusHistory);
  if (statusHistory === null) {
    return null;
  }

  return {
    number: value.number,
    createdAt: value.createdAt,
    lines,
    subtotal: value.subtotal,
    deliveryCost: value.deliveryCost,
    total: value.total,
    fulfillment: value.fulfillment,
    ...(zone === undefined ? {} : { zone }),
    address: value.address,
    contacts,
    comment: value.comment,
    payment: { method: payment.method, status: payment.status },
    status: value.status,
    statusHistory,
  };
}

/** Accepts only intact current-version storage; any corruption clears the list. */
export function parseOrdersValue(value: unknown): OrdersState {
  if (
    !isRecord(value) ||
    value.version !== ORDERS_STORAGE_VERSION ||
    !Array.isArray(value.orders)
  ) {
    return EMPTY_ORDERS_STATE;
  }

  const orders: DemoOrder[] = [];
  for (const entry of value.orders) {
    const order = parseOrder(entry);

    if (order === null) {
      // The spec clears the whole list on corrupted data, so a single broken
      // order does not leave a partial history or a reusable counter.
      return EMPTY_ORDERS_STATE;
    }

    orders.push(order);
  }

  const storedLastNumber =
    typeof value.lastNumber === 'number' ? value.lastNumber : null;

  return {
    orders,
    lastNumber: resolveLastSequence(
      storedLastNumber,
      orders.map((order) => order.number),
    ),
  };
}

/** Parses a raw storage string, dropping corrupted JSON. */
export function parseOrdersJson(raw: string | null): OrdersState {
  if (raw === null) {
    return EMPTY_ORDERS_STATE;
  }

  try {
    return parseOrdersValue(JSON.parse(raw));
  } catch {
    return EMPTY_ORDERS_STATE;
  }
}

export function serializeOrders(state: OrdersState): string {
  return JSON.stringify({
    version: ORDERS_STORAGE_VERSION,
    lastNumber: state.lastNumber,
    orders: state.orders,
  });
}

export function readOrders(storage: StorageLike | null): OrdersState {
  if (storage === null) {
    return EMPTY_ORDERS_STATE;
  }

  try {
    return parseOrdersJson(storage.getItem(ORDERS_STORAGE_KEY));
  } catch {
    return EMPTY_ORDERS_STATE;
  }
}

export function writeOrders(storage: StorageLike | null, state: OrdersState): void {
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(ORDERS_STORAGE_KEY, serializeOrders(state));
  } catch {
    // The current visit keeps working in memory; no user-facing error.
  }
}

/** Resolves `localStorage`, or `null` when the browser forbids access. */
export function resolveOrdersStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
