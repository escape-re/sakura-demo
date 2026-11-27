/**
 * Pure cart operations: add, change and remove menu lines and order additions.
 *
 * Every row is keyed by its id, repeated adds increment, quantity zero removes
 * the row and one row never exceeds `MAX_LINE_QUANTITY`. Addition rows are
 * independent of menu rows: the header counter ignores additions.
 */

import type { CartLine, CartState } from './types';

export type { CartLine, CartState } from './types';

export const MAX_LINE_QUANTITY = 99;

export const EMPTY_CART: CartState = { menuLines: [], additionLines: [] };

/** Integer quantity in `0..99`; invalid input becomes zero. */
export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 0;
  }

  return Math.min(MAX_LINE_QUANTITY, Math.max(0, Math.trunc(quantity)));
}

function addLine(lines: readonly CartLine[], id: string, quantity: number): readonly CartLine[] {
  const addition = clampQuantity(quantity);
  if (addition === 0) {
    return lines;
  }

  const index = lines.findIndex((line) => line.id === id);
  if (index === -1) {
    return [...lines, { id, quantity: addition }];
  }

  return lines.map((line, lineIndex) =>
    lineIndex === index
      ? { id, quantity: Math.min(MAX_LINE_QUANTITY, line.quantity + addition) }
      : line,
  );
}

function setLine(
  lines: readonly CartLine[],
  id: string,
  quantity: number,
): readonly CartLine[] {
  const nextQuantity = clampQuantity(quantity);
  const index = lines.findIndex((line) => line.id === id);

  if (index === -1) {
    return nextQuantity === 0 ? lines : [...lines, { id, quantity: nextQuantity }];
  }

  if (nextQuantity === 0) {
    return lines.filter((line) => line.id !== id);
  }

  return lines.map((line, lineIndex) =>
    lineIndex === index ? { id, quantity: nextQuantity } : line,
  );
}

function removeLine(lines: readonly CartLine[], id: string): readonly CartLine[] {
  return lines.filter((line) => line.id !== id);
}

export function addMenuLine(
  cart: CartState,
  menuItemId: string,
  quantity = 1,
): CartState {
  return { ...cart, menuLines: addLine(cart.menuLines, menuItemId, quantity) };
}

export function addAdditionLine(
  cart: CartState,
  additionId: string,
  quantity = 1,
): CartState {
  return { ...cart, additionLines: addLine(cart.additionLines, additionId, quantity) };
}

export function setMenuLineQuantity(
  cart: CartState,
  menuItemId: string,
  quantity: number,
): CartState {
  return { ...cart, menuLines: setLine(cart.menuLines, menuItemId, quantity) };
}

export function setAdditionLineQuantity(
  cart: CartState,
  additionId: string,
  quantity: number,
): CartState {
  return { ...cart, additionLines: setLine(cart.additionLines, additionId, quantity) };
}

export function removeMenuLine(cart: CartState, menuItemId: string): CartState {
  return { ...cart, menuLines: removeLine(cart.menuLines, menuItemId) };
}

export function removeAdditionLine(cart: CartState, additionId: string): CartState {
  return { ...cart, additionLines: removeLine(cart.additionLines, additionId) };
}

/** Header counter: sum of menu-item quantities, additions excluded. */
export function countMenuItems(cart: CartState): number {
  return cart.menuLines.reduce((total, line) => total + line.quantity, 0);
}

/** A cart with no menu lines and no additions is empty. */
export function isCartEmpty(cart: CartState): boolean {
  return cart.menuLines.length === 0 && cart.additionLines.length === 0;
}
