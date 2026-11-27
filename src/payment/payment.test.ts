// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { OrderLineSnapshot } from '../orders/types';
import { createPaymentDraft, paymentComposition, resolvePaymentAccess } from './payment';

const lines: readonly OrderLineSnapshot[] = [
  { id: 'chuka', kind: 'menu', name: 'Чука салат', price: 250, quantity: 2 },
  { id: 'sauce-cheese', kind: 'addition', name: 'Соус сырный', price: 50, quantity: 1 },
];

const deliveryDraftInput = {
  lines,
  subtotal: 550,
  deliveryCost: 50,
  fulfillment: 'delivery' as const,
  zone: { id: 'center', label: 'Центр', surcharge: 50 },
  address: 'ул. Ленина, 1',
  contacts: { name: 'Анна', phone: '+79064032868' },
  comment: 'Без лука',
};

describe('payment draft amount', () => {
  it('derives the total from the subtotal and the delivery cost', () => {
    const draft = createPaymentDraft(deliveryDraftInput);

    expect(draft.subtotal).toBe(550);
    expect(draft.deliveryCost).toBe(50);
    expect(draft.total).toBe(600);
  });

  it('keeps a pickup draft free of delivery cost and zone', () => {
    const draft = createPaymentDraft({
      ...deliveryDraftInput,
      subtotal: 500,
      deliveryCost: 0,
      fulfillment: 'pickup',
      zone: null,
      address: null,
    });

    expect(draft.total).toBe(500);
    expect(draft.fulfillment).toBe('pickup');
    expect(draft.zone).toBeNull();
    expect(draft.address).toBeNull();
  });

  it('snapshots the contacts and the order lines', () => {
    const draft = createPaymentDraft(deliveryDraftInput);

    expect(draft.contacts).toEqual({ name: 'Анна', phone: '+79064032868' });
    expect(draft.comment).toBe('Без лука');
    expect(draft.lines).toEqual(lines);
  });
});

describe('payment composition', () => {
  it('lists every line with its quantity, unit price and line amount', () => {
    const draft = createPaymentDraft(deliveryDraftInput);

    expect(paymentComposition(draft)).toEqual([
      {
        id: 'chuka',
        kind: 'menu',
        name: 'Чука салат',
        price: 250,
        quantity: 2,
        amount: 500,
      },
      {
        id: 'sauce-cheese',
        kind: 'addition',
        name: 'Соус сырный',
        price: 50,
        quantity: 1,
        amount: 50,
      },
    ]);
  });
});

describe('payment route guard', () => {
  it('opens the payment screen only with the flag on and a draft present', () => {
    expect(
      resolvePaymentAccess({
        orderMode: 'cart',
        onlinePaymentEnabled: true,
        hasDraft: true,
      }),
    ).toBe('payment');
  });

  it('sends a visitor without a draft back to checkout', () => {
    expect(
      resolvePaymentAccess({
        orderMode: 'cart',
        onlinePaymentEnabled: true,
        hasDraft: false,
      }),
    ).toBe('checkout');
  });

  it('sends a visitor back to checkout when online payment is off', () => {
    expect(
      resolvePaymentAccess({
        orderMode: 'cart',
        onlinePaymentEnabled: false,
        hasDraft: true,
      }),
    ).toBe('checkout');
  });

  it('sends a phone-only visitor home even with a draft and the flag on', () => {
    expect(
      resolvePaymentAccess({
        orderMode: 'phone-only',
        onlinePaymentEnabled: true,
        hasDraft: true,
      }),
    ).toBe('home');
  });
});
