/**
 * Pure order money in integer rubles.
 *
 * Everything here is deterministic and DOM-free: subtotal over menu lines and
 * order additions, progress toward the minimum order and the free-delivery
 * threshold, and ruble formatting. Delivery-zone cost is added in ticket #5 by
 * extending `CartTotalsInput`/`CartTotals` with a surcharge and `deliveryCost`;
 * nothing in this module depends on the selected delivery method today.
 */

import { formatRubles } from './format';

export { formatRubles };

/** A priced row: quantity is a positive integer, price is integer rubles. */
export interface MoneyLine {
  readonly price: number;
  readonly quantity: number;
}

export interface ThresholdProgress {
  readonly threshold: number;
  readonly subtotal: number;
  readonly remaining: number;
  readonly reached: boolean;
}

export interface MoneyRules {
  readonly minimumOrder: number;
  readonly freeDeliveryThreshold: number;
}

export interface CartTotalsInput extends MoneyRules {
  readonly menuLines: readonly MoneyLine[];
  readonly additionLines: readonly MoneyLine[];
}

export interface CartTotals {
  readonly subtotal: number;
  readonly minimumOrder: ThresholdProgress;
  readonly freeDelivery: ThresholdProgress;
}

/** Sum of menu lines and additions, each price multiplied by its quantity. */
export function calculateSubtotal(
  menuLines: readonly MoneyLine[],
  additionLines: readonly MoneyLine[],
): number {
  let subtotal = 0;

  for (const line of menuLines) {
    subtotal += line.price * line.quantity;
  }
  for (const line of additionLines) {
    subtotal += line.price * line.quantity;
  }

  return subtotal;
}

/** Remaining amount toward a threshold; zero once the threshold is reached. */
export function calculateThresholdProgress(
  subtotal: number,
  threshold: number,
): ThresholdProgress {
  const reached = subtotal >= threshold;

  return {
    threshold,
    subtotal,
    remaining: reached ? 0 : threshold - subtotal,
    reached,
  };
}

/** Subtotal and both threshold states for the cart page. */
export function calculateCartTotals(input: CartTotalsInput): CartTotals {
  const subtotal = calculateSubtotal(input.menuLines, input.additionLines);

  return {
    subtotal,
    minimumOrder: calculateThresholdProgress(subtotal, input.minimumOrder),
    freeDelivery: calculateThresholdProgress(subtotal, input.freeDeliveryThreshold),
  };
}
