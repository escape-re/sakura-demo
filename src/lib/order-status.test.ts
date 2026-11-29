// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  FULFILLMENT_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  canTransition,
  getAllowedTransitions,
} from './order-status';

describe('order status labels', () => {
  it('names every status in Russian', () => {
    expect(ORDER_STATUSES.map((status) => ORDER_STATUS_LABELS[status])).toEqual([
      'Новый',
      'Принят',
      'Готовится',
      'Готов к выдаче',
      'В доставке',
      'Завершён',
      'Отменён',
    ]);
  });

  it('labels both fulfillment methods', () => {
    expect(FULFILLMENT_LABELS).toEqual({ delivery: 'Доставка', pickup: 'Самовывоз' });
  });

  it('labels cash payment as cash on delivery and online as the demo payment', () => {
    expect(PAYMENT_METHOD_LABELS.cash).toBe('Оплата наличными');
    expect(PAYMENT_STATUS_LABELS.pending).toBe('ожидает оплаты');
    expect(PAYMENT_METHOD_LABELS.online).toBe('Демо-платёж онлайн');
    expect(PAYMENT_STATUS_LABELS.paid).toBe('оплачен');
  });
});

describe('order status transitions', () => {
  it('moves a delivery order through cooking to delivering and done', () => {
    expect(getAllowedTransitions('new', 'delivery')).toEqual(['accepted', 'cancelled']);
    expect(getAllowedTransitions('accepted', 'delivery')).toEqual(['cooking', 'cancelled']);
    expect(getAllowedTransitions('cooking', 'delivery')).toEqual(['delivering', 'cancelled']);
    expect(getAllowedTransitions('delivering', 'delivery')).toEqual(['done']);
    expect(getAllowedTransitions('done', 'delivery')).toEqual([]);
  });

  it('moves a pickup order to ready instead of delivering', () => {
    expect(getAllowedTransitions('cooking', 'pickup')).toEqual(['ready', 'cancelled']);
    expect(getAllowedTransitions('ready', 'pickup')).toEqual(['done']);
  });

  it('treats cancelled and done as terminal', () => {
    expect(getAllowedTransitions('cancelled', 'pickup')).toEqual([]);
    expect(getAllowedTransitions('done', 'pickup')).toEqual([]);
  });

  it('rejects forbidden transitions', () => {
    expect(canTransition('new', 'cooking', 'delivery')).toBe(false);
    expect(canTransition('new', 'accepted', 'delivery')).toBe(true);
    expect(canTransition('cooking', 'ready', 'delivery')).toBe(false);
    expect(canTransition('cooking', 'ready', 'pickup')).toBe(true);
    expect(canTransition('cooking', 'delivering', 'pickup')).toBe(false);
    expect(canTransition('ready', 'done', 'pickup')).toBe(true);
  });
});
