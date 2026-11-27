/**
 * Pure demo-payment logic: the draft created by checkout, its composition and
 * the route guard.
 *
 * The draft is an immutable snapshot of the validated checkout, so the payment
 * screen and the paid order share one source of truth even if the cart changes
 * in another tab. The amount is always derived from the subtotal and the
 * delivery cost; no component recomputes it.
 */

import type { OrderMode } from '../config/site';
import type { FulfillmentMethod } from '../lib/checkout';
import type { OrderContacts, OrderLineSnapshot, OrderZoneSnapshot } from '../orders/types';

/** Payment draft handed from checkout to the demo payment screen. */
export interface PaymentDraft {
  readonly lines: readonly OrderLineSnapshot[];
  readonly subtotal: number;
  readonly deliveryCost: number;
  /** `subtotal + deliveryCost`; derived, never supplied by a component. */
  readonly total: number;
  readonly fulfillment: FulfillmentMethod;
  readonly zone: OrderZoneSnapshot | null;
  readonly address: string | null;
  readonly contacts: OrderContacts;
  readonly comment: string;
}

/** Everything checkout knows before the total is derived. */
export interface PaymentDraftInput {
  readonly lines: readonly OrderLineSnapshot[];
  readonly subtotal: number;
  readonly deliveryCost: number;
  readonly fulfillment: FulfillmentMethod;
  readonly zone: OrderZoneSnapshot | null;
  readonly address: string | null;
  readonly contacts: OrderContacts;
  readonly comment: string;
}

/** Where a visitor may go from the `/payment` route. */
export type PaymentAccess = 'payment' | 'checkout' | 'home';

export interface PaymentAccessInput {
  readonly orderMode: OrderMode;
  readonly onlinePaymentEnabled: boolean;
  readonly hasDraft: boolean;
}

/** A priced composition row: the order line plus its amount. */
export interface PaymentCompositionLine extends OrderLineSnapshot {
  readonly amount: number;
}

/**
 * Builds the payment draft from a validated checkout and derives the total.
 * Lines and snapshots are copied so later cart edits cannot rewrite the draft.
 */
export function createPaymentDraft(input: PaymentDraftInput): PaymentDraft {
  return {
    lines: input.lines.map((line) => ({ ...line })),
    subtotal: input.subtotal,
    deliveryCost: input.deliveryCost,
    total: input.subtotal + input.deliveryCost,
    fulfillment: input.fulfillment,
    zone: input.zone === null ? null : { ...input.zone },
    address: input.address,
    contacts: { ...input.contacts },
    comment: input.comment,
  };
}

/** Composition rows with `price × quantity` amounts for the payment screen. */
export function paymentComposition(draft: PaymentDraft): PaymentCompositionLine[] {
  return draft.lines.map((line) => ({
    ...line,
    amount: line.price * line.quantity,
  }));
}

/**
 * Decides what `/payment` may show: the payment screen, a redirect to checkout,
 * or (in `phone-only`) the home page. A missing or damaged draft never opens
 * the screen, so a deep link cannot create an order out of nothing.
 */
export function resolvePaymentAccess(input: PaymentAccessInput): PaymentAccess {
  if (input.orderMode === 'phone-only') {
    return 'home';
  }

  if (!input.onlinePaymentEnabled || !input.hasDraft) {
    return 'checkout';
  }

  return 'payment';
}
