/**
 * Typed analytics events for the demo.
 *
 * Every event carries only identifiers, quantities and statuses. Names,
 * phones, addresses and free-text comments are deliberately absent from the
 * parameter types: the privacy test walks the emitted params and fails if any
 * of them appears.
 */

import type { FulfillmentMethod, PaymentMethod } from '../lib/checkout';
import type { OrderStatus } from '../lib/order-status';

/** A priced cart line reduced to what analytics may see. */
export interface CartEventParams {
  readonly itemId: string;
  readonly quantity: number;
}

export interface CheckoutItemParams {
  readonly itemId: string;
  readonly quantity: number;
}

export interface PageViewParams {
  readonly path: string;
}

export interface DemoPaymentSuccessParams {
  readonly orderNumber: string;
  readonly paymentMethod: PaymentMethod;
}

/** A declined demo payment has no order yet, so it has no parameters. */
export type DemoPaymentFailParams = Record<string, never>;

export interface OrderCreatedParams {
  readonly orderNumber: string;
  readonly paymentMethod: PaymentMethod;
  readonly fulfillment: FulfillmentMethod;
}

/** The clicked phone number itself is private, so only the intent is sent. */
export type PhoneClickParams = Record<string, never>;

export interface AdminStatusChangeParams {
  readonly orderNumber: string;
  readonly from: OrderStatus;
  readonly to: OrderStatus;
}

/** Event name → allowed parameters. Extending an event starts here. */
export interface AnalyticsEventParams {
  readonly page_view: PageViewParams;
  readonly add_to_cart: CartEventParams;
  readonly remove_from_cart: CartEventParams;
  readonly begin_checkout: { readonly items: readonly CheckoutItemParams[] };
  readonly demo_payment_success: DemoPaymentSuccessParams;
  readonly demo_payment_fail: DemoPaymentFailParams;
  readonly order_created: OrderCreatedParams;
  readonly phone_click: PhoneClickParams;
  readonly admin_status_change: AdminStatusChangeParams;
}

export type AnalyticsEventName = keyof AnalyticsEventParams;

export type AnalyticsEvent = {
  readonly [Name in AnalyticsEventName]: {
    readonly name: Name;
    readonly params: AnalyticsEventParams[Name];
  };
}[AnalyticsEventName];
