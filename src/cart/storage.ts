/**
 * Versioned cart persistence in `localStorage`.
 *
 * Reading never throws: corrupted JSON, an unknown version, unknown ids and
 * invalid quantities are dropped (or trimmed to `0..99`) and the app continues
 * with an empty or partially restored cart. Writing ignores storage failures so
 * a browser without usable `localStorage` keeps working in memory.
 */

import { MAX_LINE_QUANTITY } from './cart';
import type { CartLine, CartState } from './types';

export const CART_STORAGE_KEY = 'sakura.cart.v1';
export const CART_STORAGE_VERSION = 1;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface CartCatalog {
  readonly menuItemIds: ReadonlySet<string>;
  readonly additionIds: ReadonlySet<string>;
}

const EMPTY_CART: CartState = { menuLines: [], additionLines: [] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isKnownQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function sanitizeLines(value: unknown, knownIds: ReadonlySet<string>): CartLine[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const lines: CartLine[] = [];
  const seenIds = new Set<string>();

  for (const entry of value) {
    if (!isRecord(entry)) {
      continue;
    }

    const { id, quantity } = entry;
    if (typeof id !== 'string' || !knownIds.has(id) || seenIds.has(id)) {
      continue;
    }
    if (!isKnownQuantity(quantity)) {
      continue;
    }

    seenIds.add(id);
    lines.push({ id, quantity: Math.min(MAX_LINE_QUANTITY, quantity) });
  }

  return lines;
}

/** Accepts only the current storage version; anything else becomes empty. */
export function parseCartValue(value: unknown, catalog: CartCatalog): CartState {
  if (!isRecord(value) || value.version !== CART_STORAGE_VERSION) {
    return EMPTY_CART;
  }

  return {
    menuLines: sanitizeLines(value.menuLines, catalog.menuItemIds),
    additionLines: sanitizeLines(value.additionLines, catalog.additionIds),
  };
}

/** Parses a raw storage string, dropping corrupted JSON. */
export function parseCartJson(raw: string | null, catalog: CartCatalog): CartState {
  if (raw === null) {
    return EMPTY_CART;
  }

  try {
    return parseCartValue(JSON.parse(raw), catalog);
  } catch {
    return EMPTY_CART;
  }
}

export function serializeCart(cart: CartState): string {
  return JSON.stringify({
    version: CART_STORAGE_VERSION,
    menuLines: cart.menuLines.map((line) => ({ id: line.id, quantity: line.quantity })),
    additionLines: cart.additionLines.map((line) => ({ id: line.id, quantity: line.quantity })),
  });
}

export function readCart(storage: StorageLike | null, catalog: CartCatalog): CartState {
  if (storage === null) {
    return EMPTY_CART;
  }

  try {
    return parseCartJson(storage.getItem(CART_STORAGE_KEY), catalog);
  } catch {
    return EMPTY_CART;
  }
}

export function writeCart(storage: StorageLike | null, cart: CartState): void {
  if (storage === null) {
    return;
  }

  try {
    storage.setItem(CART_STORAGE_KEY, serializeCart(cart));
  } catch {
    // In-memory cart keeps working for this visit; no user-facing error.
  }
}

/** Resolves `localStorage`, or `null` when the browser forbids access. */
export function resolveCartStorage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
