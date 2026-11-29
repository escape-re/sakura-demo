/**
 * Shared parsers for order snapshots stored in the browser.
 *
 * The orders list and the demo-payment draft persist the same line and contact
 * shapes, so both readers use these guards instead of keeping two copies that
 * could accept different data. A zone guard stays for legacy demo orders.
 */

import type { FulfillmentMethod } from '../lib/checkout';
import type {
  OrderContacts,
  OrderLineSnapshot,
  OrderZoneSnapshot,
} from './types';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

export function isFulfillment(value: unknown): value is FulfillmentMethod {
  return value === 'delivery' || value === 'pickup';
}

/** One ordered row as it was snapshotted; unknown shapes return `null`. */
export function parseOrderLine(value: unknown): OrderLineSnapshot | null {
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

/**
 * A stored legacy zone snapshot: `null` stays `null`, a valid record is parsed
 * and `undefined` marks a corrupted value the caller must reject.
 */
export function parseOrderZone(value: unknown): OrderZoneSnapshot | null | undefined {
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

/** Order contacts with a non-empty name and normalized phone. */
export function parseOrderContacts(value: unknown): OrderContacts | null {
  if (!isRecord(value)) {
    return null;
  }

  const { name, phone } = value;
  if (typeof name !== 'string' || name === '' || typeof phone !== 'string' || phone === '') {
    return null;
  }

  return { name, phone };
}
