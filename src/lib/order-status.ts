/**
 * Demo order statuses, payment labels and allowed transitions.
 *
 * Pure and shared by the order screen and the demo admin: both read the same
 * transition table, so the demo never offers a status the lifecycle forbids.
 * `ready` belongs to pickup and `delivering` to delivery, so transitions depend
 * on the fulfillment method.
 */

import type { FulfillmentMethod, PaymentMethod } from './checkout';

export const ORDER_STATUSES = [
  'new',
  'accepted',
  'cooking',
  'ready',
  'delivering',
  'done',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Новый',
  accepted: 'Принят',
  cooking: 'Готовится',
  ready: 'Готов к выдаче',
  delivering: 'В доставке',
  done: 'Завершён',
  cancelled: 'Отменён',
};

export type PaymentStatus = 'pending' | 'paid';

export const FULFILLMENT_LABELS: Record<FulfillmentMethod, string> = {
  delivery: 'Доставка',
  pickup: 'Самовывоз',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Оплата при получении',
  online: 'Демо-платёж онлайн',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'ожидает оплаты',
  paid: 'оплачен',
};

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['accepted', 'cancelled'],
  accepted: ['cooking', 'cancelled'],
  cooking: ['ready', 'delivering', 'cancelled'],
  ready: ['done'],
  delivering: ['done'],
  done: [],
  cancelled: [],
};

/** Transitions the demo admin may offer from `status` for this fulfillment. */
export function getAllowedTransitions(
  status: OrderStatus,
  fulfillment: FulfillmentMethod,
): readonly OrderStatus[] {
  return TRANSITIONS[status].filter((next) => {
    if (next === 'ready') {
      return fulfillment === 'pickup';
    }
    if (next === 'delivering') {
      return fulfillment === 'delivery';
    }

    return true;
  });
}

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  fulfillment: FulfillmentMethod,
): boolean {
  return getAllowedTransitions(from, fulfillment).includes(to);
}
