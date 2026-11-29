import { describe, expect, it, vi } from 'vitest';

import type { StorageLike } from '../lib/storage';
import {
  CHECKOUT_STORAGE_KEY,
  CHECKOUT_STORAGE_VERSION,
  EMPTY_CHECKOUT_DRAFT,
  clearCheckoutDraft,
  parseCheckoutDraft,
  readCheckoutDraft,
  serializeCheckoutDraft,
  writeCheckoutDraft,
} from './storage';

const filledDraft = {
  name: 'Анна',
  phone: '8 906 403-28-68',
  fulfillment: 'pickup' as const,
  address: 'ул. Ленина, 1',
  comment: 'Без лука',
  paymentMethod: 'cash' as const,
};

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

describe('checkout draft storage key', () => {
  it('is versioned', () => {
    expect(CHECKOUT_STORAGE_KEY).toBe('sakura.checkout.v1');
    expect(CHECKOUT_STORAGE_VERSION).toBe(1);
  });
});

describe('checkout draft round trip', () => {
  it('starts with an empty delivery draft', () => {
    expect(parseCheckoutDraft(null)).toEqual(EMPTY_CHECKOUT_DRAFT);
    expect(EMPTY_CHECKOUT_DRAFT.fulfillment).toBe('delivery');
    expect(EMPTY_CHECKOUT_DRAFT.paymentMethod).toBe('cash');
  });

  it('restores every field it persists', () => {
    const storage = createStorage();

    writeCheckoutDraft(storage, filledDraft);

    expect(readCheckoutDraft(storage)).toEqual(filledDraft);
    expect(JSON.parse(serializeCheckoutDraft(filledDraft))).toMatchObject({
      version: 1,
      name: 'Анна',
      fulfillment: 'pickup',
      address: 'ул. Ленина, 1',
      comment: 'Без лука',
      paymentMethod: 'cash',
    });
  });

  it('ignores a legacy zone id from an older draft', () => {
    const raw = payload({
      version: 1,
      name: 'Анна',
      phone: '',
      fulfillment: 'delivery',
      zoneId: 'center',
      address: 'ул. Ленина, 1',
      comment: '',
      paymentMethod: 'cash',
    });

    const draft = parseCheckoutDraft(raw);

    expect(draft).toEqual({
      ...EMPTY_CHECKOUT_DRAFT,
      name: 'Анна',
      address: 'ул. Ленина, 1',
    });
    expect(serializeCheckoutDraft(filledDraft)).not.toContain('zoneId');
  });

  it('does not persist privacy consent', () => {
    const storage = createStorage();

    writeCheckoutDraft(storage, filledDraft);

    expect(readCheckoutDraft(storage)).not.toHaveProperty('consent');
  });
});

describe('damaged or foreign drafts', () => {
  it.each([
    ['corrupted JSON', '{not json'],
    ['an empty string', ''],
    ['a JSON primitive', '"draft"'],
    ['a missing version', payload({ name: 'Анна' })],
    ['an unknown version', payload({ version: 99, name: 'Анна' })],
  ])('falls back to a safe empty draft for %s', (_label, raw) => {
    expect(parseCheckoutDraft(raw)).toEqual(EMPTY_CHECKOUT_DRAFT);
  });

  it('replaces invalid field values with safe defaults', () => {
    const draft = parseCheckoutDraft(
      payload({
        version: 1,
        name: 42,
        phone: null,
        fulfillment: 'teleport',
        address: {},
        comment: 'ok',
        paymentMethod: 'crypto',
      }),
    );

    expect(draft).toEqual({ ...EMPTY_CHECKOUT_DRAFT, comment: 'ok' });
  });
});

describe('clearing the checkout draft', () => {
  it('removes the stored draft after a successful order', () => {
    const storage = createStorage();
    writeCheckoutDraft(storage, filledDraft);

    clearCheckoutDraft(storage);

    expect(storage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
    expect(readCheckoutDraft(storage)).toEqual(EMPTY_CHECKOUT_DRAFT);
  });
});

describe('unavailable checkout storage', () => {
  it('reads an empty draft when storage is missing or blocked', () => {
    expect(readCheckoutDraft(null)).toEqual(EMPTY_CHECKOUT_DRAFT);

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

    expect(readCheckoutDraft(blocked)).toEqual(EMPTY_CHECKOUT_DRAFT);
    expect(() => writeCheckoutDraft(blocked, filledDraft)).not.toThrow();
    expect(() => clearCheckoutDraft(blocked)).not.toThrow();
    expect(() => writeCheckoutDraft(null, filledDraft)).not.toThrow();
    expect(() => clearCheckoutDraft(null)).not.toThrow();
  });
});
