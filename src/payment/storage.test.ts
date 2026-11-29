// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import type { StorageLike } from '../lib/storage';
import { createPaymentDraft, type PaymentDraft } from './payment';
import {
  PAYMENT_STORAGE_KEY,
  PAYMENT_STORAGE_VERSION,
  clearPaymentDraft,
  parsePaymentDraft,
  readPaymentDraft,
  serializePaymentDraft,
  writePaymentDraft,
} from './storage';

const draft: PaymentDraft = createPaymentDraft({
  lines: [{ id: 'chuka', kind: 'menu', name: 'Чука салат', price: 250, quantity: 2 }],
  subtotal: 500,
  deliveryCost: 50,
  fulfillment: 'delivery',
  address: 'ул. Ленина, 1',
  contacts: { name: 'Анна', phone: '+79064032868' },
  comment: 'Без лука',
});

function createStorage(): StorageLike & { readonly values: Map<string, string> } {
  const values = new Map<string, string>();

  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

function payload(value: unknown): string {
  return JSON.stringify(value);
}

function storedDraft(patch: Record<string, unknown> = {}): string {
  return payload({
    version: PAYMENT_STORAGE_VERSION,
    lines: draft.lines,
    subtotal: draft.subtotal,
    deliveryCost: draft.deliveryCost,
    total: draft.total,
    fulfillment: draft.fulfillment,
    address: draft.address,
    contacts: draft.contacts,
    comment: draft.comment,
    ...patch,
  });
}

describe('payment draft storage key', () => {
  it('is versioned', () => {
    expect(PAYMENT_STORAGE_KEY).toBe('sakura.payment.v1');
    expect(PAYMENT_STORAGE_VERSION).toBe(1);
  });
});

describe('payment draft round trip', () => {
  it('restores the whole draft it persists', () => {
    const storage = createStorage();

    writePaymentDraft(storage, draft);

    expect(readPaymentDraft(storage)).toEqual(draft);
    expect(JSON.parse(storedDraft())).toMatchObject({
      version: 1,
      subtotal: 500,
      deliveryCost: 50,
      total: 550,
      fulfillment: 'delivery',
      address: 'ул. Ленина, 1',
      contacts: { name: 'Анна', phone: '+79064032868' },
    });
  });

  it('has no draft before checkout hands one over', () => {
    expect(parsePaymentDraft(null)).toBeNull();
    expect(readPaymentDraft(createStorage())).toBeNull();
  });
});

describe('damaged or foreign payment drafts', () => {
  it.each([
    ['corrupted JSON', '{not json'],
    ['an empty string', ''],
    ['a JSON primitive', '"draft"'],
    ['a missing version', payload({ subtotal: 500 })],
    ['an unknown version', payload({ version: 99, subtotal: 500 })],
  ])('rejects %s', (_label, raw) => {
    expect(parsePaymentDraft(raw)).toBeNull();
  });

  it.each([
    ['a total that does not add up', { total: 999 }],
    ['an empty composition', { lines: [] }],
    ['a line without a name', { lines: [{ id: 'chuka', kind: 'menu', name: '', price: 250, quantity: 2 }] }],
    ['a fractional price', { lines: [{ id: 'chuka', kind: 'menu', name: 'Чука', price: 2.5, quantity: 2 }] }],
    ['a zero quantity', { lines: [{ id: 'chuka', kind: 'menu', name: 'Чука', price: 250, quantity: 0 }] }],
    ['an unknown fulfillment', { fulfillment: 'teleport' }],
    ['a delivery without an address', { address: '' }],
    ['contacts without a phone', { contacts: { name: 'Анна', phone: '' } }],
    ['a non-string comment', { comment: 42 }],
  ])('rejects a draft with %s', (_label, patch) => {
    expect(parsePaymentDraft(storedDraft(patch))).toBeNull();
  });

  it('accepts a pickup draft without an address', () => {
    const pickup = createPaymentDraft({
      ...draft,
      subtotal: 500,
      deliveryCost: 0,
      fulfillment: 'pickup',
      address: null,
    });

    expect(parsePaymentDraft(serializePaymentDraft(pickup))).toEqual(pickup);
  });

  it('ignores a legacy zone field from an older draft', () => {
    const parsed = parsePaymentDraft(
      storedDraft({ zone: { id: 'center', label: 'Центр', surcharge: 50 } }),
    );

    expect(parsed).toEqual(draft);
    expect(parsed).not.toHaveProperty('zone');
  });
});

describe('clearing the payment draft', () => {
  it('removes the stored draft after a successful demo payment', () => {
    const storage = createStorage();
    writePaymentDraft(storage, draft);

    clearPaymentDraft(storage);

    expect(storage.getItem(PAYMENT_STORAGE_KEY)).toBeNull();
    expect(readPaymentDraft(storage)).toBeNull();
  });
});

describe('unavailable payment storage', () => {
  it('works without storage and never throws when it is blocked', () => {
    expect(readPaymentDraft(null)).toBeNull();

    const blocked: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
      removeItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
    };

    expect(readPaymentDraft(blocked)).toBeNull();
    expect(() => writePaymentDraft(blocked, draft)).not.toThrow();
    expect(() => clearPaymentDraft(blocked)).not.toThrow();
    expect(() => writePaymentDraft(null, draft)).not.toThrow();
    expect(() => clearPaymentDraft(null)).not.toThrow();
  });
});
