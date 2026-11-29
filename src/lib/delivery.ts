/**
 * Delivery cost for the checkout summary.
 *
 * Pure and DOM-free. Rules from the brief:
 * - pickup has no minimum order and no surcharge, delivery is free;
 * - below the minimum order delivery is not calculated and checkout is blocked;
 * - from the minimum to the free-delivery threshold city delivery costs a fixed
 *   `cityDeliveryFee` (50 ₽);
 * - from the threshold delivery is free.
 */

import type { FulfillmentMethod } from './checkout';
import type { MoneyRules } from './money';

export type DeliveryCostStatus = 'pickup' | 'below-minimum' | 'free' | 'surcharge';

/** Money rules plus the one delivery-only value; thresholds come from `MoneyRules`. */
export interface DeliveryRules extends MoneyRules {
  /** Fixed city delivery fee charged between the minimum and the threshold. */
  readonly cityDeliveryFee: number;
}

export interface DeliveryCostInput {
  readonly fulfillment: FulfillmentMethod;
  /** Cart subtotal, additions included. */
  readonly subtotal: number;
  /** Minimum order, free-delivery threshold and city fee from the site config. */
  readonly rules: DeliveryRules;
}

export interface DeliveryCostResult {
  readonly status: DeliveryCostStatus;
  /** `null` while the amount is unknown: below the minimum order. */
  readonly deliveryCost: number | null;
  /** Subtotal plus a known delivery cost. */
  readonly total: number;
  readonly missingToMinimum: number;
}

/** Delivery cost and order total for the selected fulfillment method. */
export function calculateDeliveryCost(input: DeliveryCostInput): DeliveryCostResult {
  const { fulfillment, subtotal, rules } = input;

  if (fulfillment === 'pickup') {
    return { status: 'pickup', deliveryCost: 0, total: subtotal, missingToMinimum: 0 };
  }

  if (subtotal < rules.minimumOrder) {
    return {
      status: 'below-minimum',
      deliveryCost: null,
      total: subtotal,
      missingToMinimum: rules.minimumOrder - subtotal,
    };
  }

  if (subtotal >= rules.freeDeliveryThreshold) {
    return { status: 'free', deliveryCost: 0, total: subtotal, missingToMinimum: 0 };
  }

  return {
    status: 'surcharge',
    deliveryCost: rules.cityDeliveryFee,
    total: subtotal + rules.cityDeliveryFee,
    missingToMinimum: 0,
  };
}
