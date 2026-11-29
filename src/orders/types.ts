/** Typed demo order: a snapshot of what was ordered, not a live cart. */

import type { FulfillmentMethod, PaymentMethod } from '../lib/checkout';
import type { OrderStatus, PaymentStatus } from '../lib/order-status';

/**
 * Delivery-zone values copied into orders created before the fixed city fee.
 * Kept only so old demo orders still read; new orders do not write this field.
 */
export interface OrderZoneSnapshot {
  readonly id: string;
  readonly label: string;
  readonly surcharge: number;
}

export interface OrderContacts {
  readonly name: string;
  /** Normalized `+7XXXXXXXXXX`. */
  readonly phone: string;
}

export interface OrderLineSnapshot {
  readonly id: string;
  readonly kind: 'menu' | 'addition';
  readonly name: string;
  readonly price: number;
  readonly quantity: number;
}

export interface OrderStatusEntry {
  readonly status: OrderStatus;
  /** ISO timestamp. */
  readonly at: string;
}

export interface OrderPayment {
  readonly method: PaymentMethod;
  readonly status: PaymentStatus;
}

export interface DemoOrder {
  /** `D-1042`. */
  readonly number: string;
  /** ISO timestamp; displayed in Europe/Volgograd time. */
  readonly createdAt: string;
  readonly lines: readonly OrderLineSnapshot[];
  readonly subtotal: number;
  readonly deliveryCost: number;
  readonly total: number;
  readonly fulfillment: FulfillmentMethod;
  /** Legacy field from orders created before the fixed city fee; absent on new orders. */
  readonly zone?: OrderZoneSnapshot | null;
  readonly address: string | null;
  readonly contacts: OrderContacts;
  readonly comment: string;
  readonly payment: OrderPayment;
  readonly status: OrderStatus;
  readonly statusHistory: readonly OrderStatusEntry[];
}

/** Everything persisted next to the demo orders, including the numbering counter. */
export interface OrdersState {
  readonly orders: readonly DemoOrder[];
  /** Last issued sequence; the next order gets `lastNumber + 1`. */
  readonly lastNumber: number;
}

export interface NewOrderInput {
  readonly lines: readonly OrderLineSnapshot[];
  readonly subtotal: number;
  readonly deliveryCost: number;
  readonly total: number;
  readonly fulfillment: FulfillmentMethod;
  /** Legacy field from orders created before the fixed city fee; absent on new orders. */
  readonly zone?: OrderZoneSnapshot | null;
  readonly address: string | null;
  readonly contacts: OrderContacts;
  readonly comment: string;
  readonly paymentMethod: PaymentMethod;
  readonly paymentStatus: PaymentStatus;
  readonly createdAt: Date;
}
