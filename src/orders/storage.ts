/**
 * Versioned demo-order persistence in `localStorage`.
 *
 * The stored value holds the orders and the numbering counter in one entry.
 * Reading never throws: corrupted JSON, an unknown version and malformed orders
 * are dropped, and the counter is rebuilt from the remaining order numbers so
 * the demo keeps working. Writing ignores storage failures.
 */

import type { FulfillmentMethod, PaymentMethod } from '../lib/checkout';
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
import type {
  DemoOrder,
  OrderLineSnapshot,
  OrderStatusEntry,
  OrderZoneSnapshot,
  OrdersState,
} from './types';

export const ORDERS_STORAGE_KEY = 'sakura.orders.v1';
export const ORDERS_STORAGE_VERSION = 1;

const FULFILLMENTS: readonly FulfillmentMethod[] = ['delivery', 'pickup'];
const PAYMENT_METHODS: readonly PaymentMethod[] = ['cash', 'online'];
const PAYMENT_STATUSES: readonly PaymentStatus[] = ['pending', 'paid'];

export const EMPTY_ORDERS_STATE: OrdersState = {
  orders: [],
  lastNumber: INITIAL_ORDER_SEQUENCE,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime());
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

function isFulfillment(value: unknown): value is FulfillmentMethod {
  return typeof value === 'string' && (FULFILLMENTS as readonly string[]).includes(value);
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === 'string' && (PAYMENT_METHODS as readonly string[]).includes(value);
}

function isPaymentStatus(value: unknown): value is PaymentStatus {
  return typeof value === 'string' && (PAYMENT_STATUSES as readonly string[]).includes(value);
}

function parseLine(value: unknown): OrderLineSnapshot | null {
  if (!isRecord(value)) {
    return null;
  }

  const { id, kind, name, price, quantity } = value;
  if (typeof id !== 'string' || id === '' || (kind !== 'menu' && kind !== 'addition')) {
    return null;
  }
  if (typeof name !== 'string' || name === '' || !isNonNegativeInteger(price)) {
    return null;
  }
  if (!isPositiveInteger(quantity)) {
    return null;
  }

  return { id, kind, name, price, quantity };
}

function parseZone(value: unknown): OrderZoneSnapshot | null | undefined {
  if (value === null) {
    return null;
  }
  if (!isRecord(value)) {
    return undefined;
  }

  const { id, label, surcharge } = value;
  if (typeof id !== 'string' || id === '' || typeof label !== 'string') {
    return undefined;
  }
  if (!isNonNegativeInteger(surcharge)) {
    return undefined;
  }

  return { id, label, surcharge };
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
  if (!isFulfillment(value.fulfillment) || !isOrderStatus(value.status)) {
    return null;
  }

  const zone = parseZone(value.zone);
  if (zone === undefined) {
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

  const contacts = value.contacts;
  if (
    !isRecord(contacts) ||
    typeof contacts.name !== 'string' ||
    typeof contacts.phone !== 'string'
  ) {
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
  const lines = value.lines.map(parseLine);
  if (lines.some((line) => line === null)) {
    return null;
  }

  const statusHistory = parseStatusHistory(value.statusHistory);
  if (statusHistory === null) {
    return null;
  }

  return {
    number: value.number,
    createdAt: value.createdAt,
    lines: lines as OrderLineSnapshot[],
    subtotal: value.subtotal,
    deliveryCost: value.deliveryCost,
    total: value.total,
    fulfillment: value.fulfillment,
    zone,
    address: value.address,
    contacts: { name: contacts.name, phone: contacts.phone },
    comment: value.comment,
    payment: { method: payment.method, status: payment.status },
    status: value.status,
    statusHistory,
  };
}

/** Accepts only the current storage version; anything else becomes empty. */
export function parseOrdersValue(value: unknown): OrdersState {
  if (!isRecord(value) || value.version !== ORDERS_STORAGE_VERSION) {
    return EMPTY_ORDERS_STATE;
  }

  const orders = Array.isArray(value.orders)
    ? value.orders.flatMap<DemoOrder>((entry) => {
        const order = parseOrder(entry);

        return order === null ? [] : [order];
      })
    : [];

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
