/**
 * Checkout draft in `sessionStorage`.
 *
 * The draft keeps the visitor's contacts and delivery choices through a reload,
 * a remount and a trip to the demo payment screen. It never stores consent:
 * the visitor confirms the policy on every checkout. Corrupted or unavailable
 * storage falls back to a safe empty draft.
 */

import type { FulfillmentMethod, PaymentMethod } from '../lib/checkout';
import { type StorageLike, removeStoredItem } from '../lib/storage';

export const CHECKOUT_STORAGE_KEY = 'sakura.checkout.v1';
export const CHECKOUT_STORAGE_VERSION = 1;

export interface CheckoutDraft {
  readonly name: string;
  /** Raw input; normalized by the pure validation on submit. */
  readonly phone: string;
  readonly fulfillment: FulfillmentMethod;
  readonly zoneId: string;
  readonly address: string;
  readonly comment: string;
  readonly paymentMethod: PaymentMethod;
}

export const EMPTY_CHECKOUT_DRAFT: CheckoutDraft = {
  name: '',
  phone: '',
  fulfillment: 'delivery',
  zoneId: '',
  address: '',
  comment: '',
  paymentMethod: 'cash',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function fulfillment(value: unknown): FulfillmentMethod {
  return value === 'pickup' ? 'pickup' : 'delivery';
}

function paymentMethod(value: unknown): PaymentMethod {
  return value === 'online' ? 'online' : 'cash';
}

/** Accepts only the current version; anything else becomes the empty draft. */
export function parseCheckoutDraft(raw: string | null): CheckoutDraft {
  if (raw === null) {
    return EMPTY_CHECKOUT_DRAFT;
  }

  try {
    return parseCheckoutDraftValue(JSON.parse(raw));
  } catch {
    return EMPTY_CHECKOUT_DRAFT;
  }
}

function parseCheckoutDraftValue(value: unknown): CheckoutDraft {
  if (!isRecord(value) || value.version !== CHECKOUT_STORAGE_VERSION) {
    return EMPTY_CHECKOUT_DRAFT;
  }

  return {
    name: text(value.name),
    phone: text(value.phone),
    fulfillment: fulfillment(value.fulfillment),
    zoneId: text(value.zoneId),
    address: text(value.address),
    comment: text(value.comment),
    paymentMethod: paymentMethod(value.paymentMethod),
  };
}

export function serializeCheckoutDraft(draft: CheckoutDraft): string {
  return JSON.stringify({
    version: CHECKOUT_STORAGE_VERSION,
    name: draft.name,
    phone: draft.phone,
    fulfillment: draft.fulfillment,
    zoneId: draft.zoneId,
    address: draft.address,
    comment: draft.comment,
    paymentMethod: draft.paymentMethod,
  });
}

export function readCheckoutDraft(storage: StorageLike | null): CheckoutDraft {
  if (storage === null) {
    return EMPTY_CHECKOUT_DRAFT;
  }

  try {
    return parseCheckoutDraft(storage.getItem(CHECKOUT_STORAGE_KEY));
  } catch {
    return EMPTY_CHECKOUT_DRAFT;
  }
}

export function writeCheckoutDraft(storage: StorageLike | null, draft: CheckoutDraft): void {
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(CHECKOUT_STORAGE_KEY, serializeCheckoutDraft(draft));
  } catch {
    // The form keeps working in memory until the page is reloaded.
  }
}

export function clearCheckoutDraft(storage: StorageLike | null): void {
  removeStoredItem(storage, CHECKOUT_STORAGE_KEY);
}

/** Resolves `sessionStorage`, or `null` when the browser forbids access. */
export function resolveCheckoutStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
