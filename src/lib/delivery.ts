/**
 * Delivery cost for the checkout summary.
 *
 * Pure and DOM-free. Rules from the brief:
 * - pickup has no minimum order and no surcharge, delivery is free;
 * - below the minimum order delivery is not calculated and checkout is blocked;
 * - from the minimum to the free-delivery threshold delivery costs the selected
 *   zone surcharge (0/50/100 ₽);
 * - from the threshold delivery is free and the zone surcharge is waived;
 * - with the delivery-zones flag off delivery is free, the minimum still applies.
 */

import type { FulfillmentMethod } from './checkout';
import type { MoneyRules } from './money';

export type DeliveryCostStatus =
  | 'pickup'
  | 'below-minimum'
  | 'zone-required'
  | 'free'
  | 'surcharge';

export interface DeliveryCostInput {
  readonly fulfillment: FulfillmentMethod;
  /** Cart subtotal, additions included. */
  readonly subtotal: number;
  /** Surcharge of the selected zone; `null` while no zone is selected. */
  readonly zoneSurcharge: number | null;
  readonly zonesEnabled: boolean;
  /** Minimum order and free-delivery threshold from the site config. */
  readonly rules: MoneyRules;
}

export interface DeliveryCostResult {
  readonly status: DeliveryCostStatus;
  /** `null` while the amount is unknown: below the minimum or no zone yet. */
  readonly deliveryCost: number | null;
  /** Subtotal plus a known delivery cost. */
  readonly total: number;
  readonly missingToMinimum: number;
}

/** Delivery cost and order total for the selected fulfillment method. */
export function calculateDeliveryCost(input: DeliveryCostInput): DeliveryCostResult {
  const { fulfillment, subtotal, zoneSurcharge, zonesEnabled } = input;

  if (fulfillment === 'pickup') {
    return { status: 'pickup', deliveryCost: 0, total: subtotal, missingToMinimum: 0 };
  }

  if (subtotal < input.rules.minimumOrder) {
    return {
      status: 'below-minimum',
      deliveryCost: null,
      total: subtotal,
      missingToMinimum: input.rules.minimumOrder - subtotal,
    };
  }

  if (!zonesEnabled || subtotal >= input.rules.freeDeliveryThreshold) {
    return { status: 'free', deliveryCost: 0, total: subtotal, missingToMinimum: 0 };
  }

  if (zoneSurcharge === null) {
    return { status: 'zone-required', deliveryCost: null, total: subtotal, missingToMinimum: 0 };
  }

  return {
    status: 'surcharge',
    deliveryCost: zoneSurcharge,
    total: subtotal + zoneSurcharge,
    missingToMinimum: 0,
  };
}
