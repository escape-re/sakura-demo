// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  calculateCartTotals,
  calculateSubtotal,
  calculateThresholdProgress,
  formatRubles,
} from './money';

describe('calculateSubtotal', () => {
  it('sums menu lines and order additions with their quantities', () => {
    const subtotal = calculateSubtotal(
      [
        { price: 250, quantity: 1 },
        { price: 530, quantity: 2 },
      ],
      [
        { price: 50, quantity: 1 },
        { price: 10, quantity: 2 },
      ],
    );

    expect(subtotal).toBe(1380);
  });

  it('returns zero for an empty order', () => {
    expect(calculateSubtotal([], [])).toBe(0);
  });

  it('keeps every amount an integer number of rubles', () => {
    const lines = [{ price: 130, quantity: 3 }];
    const subtotal = calculateSubtotal(lines, [{ price: 20, quantity: 2 }]);

    expect(Number.isInteger(subtotal)).toBe(true);
    expect(subtotal).toBe(430);
  });
});

describe('calculateThresholdProgress', () => {
  it.each([
    [0, 300, 300, false],
    [299, 300, 1, false],
    [300, 300, 0, true],
    [301, 300, 0, true],
    [899, 900, 1, false],
    [900, 900, 0, true],
    [1030, 900, 0, true],
  ])(
    'reports subtotal %i against threshold %i as remaining %i and reached %s',
    (subtotal, threshold, remaining, reached) => {
      expect(calculateThresholdProgress(subtotal, threshold)).toEqual({
        threshold,
        subtotal,
        remaining,
        reached,
      });
    },
  );
});

describe('calculateCartTotals', () => {
  it('combines subtotal with minimum-order and free-delivery progress', () => {
    const totals = calculateCartTotals({
      menuLines: [{ price: 250, quantity: 1 }],
      additionLines: [{ price: 50, quantity: 1 }],
      minimumOrder: 300,
      freeDeliveryThreshold: 900,
    });

    expect(totals.subtotal).toBe(300);
    expect(totals.minimumOrder.reached).toBe(true);
    expect(totals.freeDelivery.reached).toBe(false);
    expect(totals.freeDelivery.remaining).toBe(600);
  });

  it('counts additions toward both thresholds', () => {
    const below = calculateCartTotals({
      menuLines: [{ price: 250, quantity: 1 }],
      additionLines: [{ price: 30, quantity: 1 }],
      minimumOrder: 300,
      freeDeliveryThreshold: 900,
    });
    const atMinimum = calculateCartTotals({
      menuLines: [{ price: 250, quantity: 1 }],
      additionLines: [{ price: 50, quantity: 1 }],
      minimumOrder: 300,
      freeDeliveryThreshold: 900,
    });

    expect(below.minimumOrder.remaining).toBe(20);
    expect(atMinimum.minimumOrder.reached).toBe(true);
  });
});

describe('formatRubles', () => {
  it('formats integer rubles with grouped digits and the ruble sign', () => {
    expect(formatRubles(0)).toBe('0 ₽');
    expect(formatRubles(300)).toBe('300 ₽');
    expect(formatRubles(1355)).toBe('1 355 ₽');
    expect(formatRubles(1_000_000)).toBe('1 000 000 ₽');
  });
});
