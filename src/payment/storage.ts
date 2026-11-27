/**
 * Versioned demo-payment draft in `sessionStorage`.
 *
 * Checkout writes the draft on a valid online submit; the `/payment` route guard
 * reads it. The draft lives in the session so it survives a reload and a trip
 * back from the payment screen, and is cleared only after a paid order. Damaged
 * or unavailable storage yields `null`, which the guard turns into a redirect
 * to checkout instead of an empty payment screen.
 */

import type { FulfillmentMethod } from '../lib/checkout';
import { removeStoredItem, type StorageLike } from '../lib/storage';
import type { OrderContacts, OrderLineSnapshot, OrderZoneSnapshot } from '../orders/types';
import type { PaymentDraft } from './payment';

export const PAYMENT_STORAGE_KEY = 'sakura.payment.v1';
export const PAYMENT_STORAGE_VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isFulfillment(value: unknown): value is FulfillmentMethod {
  return value === 'delivery' || value === 'pickup';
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

function parseContacts(value: unknown): OrderContacts | null {
  if (!isRecord(value)) {
    return null;
  }

  const { name, phone } = value;
  if (typeof name !== 'string' || name === '' || typeof phone !== 'string' || phone === '') {
    return null;
  }

  return { name, phone };
}

function parseDraftValue(value: unknown): PaymentDraft | null {
  if (!isRecord(value) || value.version !== PAYMENT_STORAGE_VERSION) {
    return null;
  }

  if (
    !isNonNegativeInteger(value.subtotal) ||
    !isNonNegativeInteger(value.deliveryCost) ||
    !isNonNegativeInteger(value.total)
  ) {
    return null;
  }

  // A tampered total must not make the payment screen disagree with the order.
  if (value.total !== value.subtotal + value.deliveryCost) {
    return null;
  }

  if (!isFulfillment(value.fulfillment)) {
    return null;
  }

  const zone = parseZone(value.zone);
  if (zone === undefined) {
    return null;
  }

  if (value.address !== null && typeof value.address !== 'string') {
    return null;
  }
  if (value.fulfillment === 'delivery' && (typeof value.address !== 'string' || value.address.trim() === '')) {
    return null;
  }

  const contacts = parseContacts(value.contacts);
  if (contacts === null) {
    return null;
  }

  if (typeof value.comment !== 'string') {
    return null;
  }

  if (!Array.isArray(value.lines) || value.lines.length === 0) {
    return null;
  }

  const lines: OrderLineSnapshot[] = [];
  for (const entry of value.lines) {
    const line = parseLine(entry);
    if (line === null) {
      return null;
    }
    lines.push(line);
  }

  return {
    lines,
    subtotal: value.subtotal,
    deliveryCost: value.deliveryCost,
    total: value.total,
    fulfillment: value.fulfillment,
    zone,
    address: value.address,
    contacts,
    comment: value.comment,
  };
}

/** Accepts only the current version and a coherent draft; anything else is `null`. */
export function parsePaymentDraft(raw: string | null): PaymentDraft | null {
  if (raw === null) {
    return null;
  }

  try {
    return parseDraftValue(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function serializePaymentDraft(draft: PaymentDraft): string {
  return JSON.stringify({
    version: PAYMENT_STORAGE_VERSION,
    lines: draft.lines,
    subtotal: draft.subtotal,
    deliveryCost: draft.deliveryCost,
    total: draft.total,
    fulfillment: draft.fulfillment,
    zone: draft.zone,
    address: draft.address,
    contacts: draft.contacts,
    comment: draft.comment,
  });
}

export function readPaymentDraft(storage: StorageLike | null): PaymentDraft | null {
  if (storage === null) {
    return null;
  }

  try {
    return parsePaymentDraft(storage.getItem(PAYMENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writePaymentDraft(storage: StorageLike | null, draft: PaymentDraft): void {
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(PAYMENT_STORAGE_KEY, serializePaymentDraft(draft));
  } catch {
    // The current visit keeps working in memory; no user-facing error.
  }
}

export function clearPaymentDraft(storage: StorageLike | null): void {
  removeStoredItem(storage, PAYMENT_STORAGE_KEY);
}

/** Resolves `sessionStorage`, or `null` when the browser forbids access. */
export function resolvePaymentStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
