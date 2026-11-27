/**
 * Versioned demo-payment draft in `sessionStorage`.
 *
 * Checkout writes the draft on a valid online submit; the `/payment` route guard
 * reads it. The draft lives in the session so it survives a reload and a trip
 * back from the payment screen, and is cleared only after a paid order. Damaged
 * or unavailable storage yields `null`, which the guard turns into a redirect
 * to checkout instead of an empty payment screen.
 */

import { removeStoredItem, type StorageLike } from '../lib/storage';
import {
  isNonNegativeInteger,
  isRecord,
  parseOrderContacts,
  parseOrderLine,
  parseOrderZone,
} from '../orders/snapshot';
import type { OrderLineSnapshot } from '../orders/types';
import type { PaymentDraft } from './payment';

export const PAYMENT_STORAGE_KEY = 'sakura.payment.v1';
export const PAYMENT_STORAGE_VERSION = 1;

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

  if (value.fulfillment !== 'delivery' && value.fulfillment !== 'pickup') {
    return null;
  }

  const zone = parseOrderZone(value.zone);
  if (zone === undefined) {
    return null;
  }

  if (value.address !== null && typeof value.address !== 'string') {
    return null;
  }
  if (value.fulfillment === 'delivery' && (typeof value.address !== 'string' || value.address.trim() === '')) {
    return null;
  }

  const contacts = parseOrderContacts(value.contacts);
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
    const line = parseOrderLine(entry);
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
