// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { calculateDeliveryCost, type DeliveryCostInput, type DeliveryRules } from './delivery';

const rules: DeliveryRules = {
  minimumOrder: 300,
  freeDeliveryThreshold: 900,
  cityDeliveryFee: 50,
};

function input(patch: Partial<DeliveryCostInput> = {}): DeliveryCostInput {
  return {
    fulfillment: 'delivery',
    subtotal: 300,
    rules,
    ...patch,
  };
}

describe('pickup', () => {
  it('costs nothing and ignores the minimum order', () => {
    const result = calculateDeliveryCost(input({ fulfillment: 'pickup', subtotal: 0 }));

    expect(result.status).toBe('pickup');
    expect(result.deliveryCost).toBe(0);
    expect(result.total).toBe(0);
    expect(result.missingToMinimum).toBe(0);
  });

  it('lets a pickup order below the minimum through at its subtotal', () => {
    const result = calculateDeliveryCost(input({ fulfillment: 'pickup', subtotal: 250 }));

    expect(result.deliveryCost).toBe(0);
    expect(result.total).toBe(250);
  });
});

describe('delivery below the minimum order', () => {
  it('does not calculate delivery at 299 and reports the missing ruble', () => {
    const result = calculateDeliveryCost(input({ subtotal: 299 }));

    expect(result.status).toBe('below-minimum');
    expect(result.deliveryCost).toBeNull();
    expect(result.total).toBe(299);
    expect(result.missingToMinimum).toBe(1);
  });

  it('starts charging the city fee at exactly 300', () => {
    const result = calculateDeliveryCost(input({ subtotal: 300 }));

    expect(result.status).toBe('surcharge');
    expect(result.deliveryCost).toBe(50);
    expect(result.total).toBe(350);
    expect(result.missingToMinimum).toBe(0);
  });
});

describe('fixed city delivery fee', () => {
  it.each([
    [300, 350],
    [500, 550],
    [899, 949],
  ])('adds 50 ₽ to a %i ₽ delivery order', (subtotal, total) => {
    const result = calculateDeliveryCost(input({ subtotal }));

    expect(result.status).toBe('surcharge');
    expect(result.deliveryCost).toBe(50);
    expect(result.total).toBe(total);
  });

  it('reads the fee and the threshold from the rules', () => {
    const result = calculateDeliveryCost(
      input({
        subtotal: 400,
        rules: { minimumOrder: 300, freeDeliveryThreshold: 1000, cityDeliveryFee: 70 },
      }),
    );

    expect(result.status).toBe('surcharge');
    expect(result.deliveryCost).toBe(70);
    expect(result.total).toBe(470);
  });
});

describe('free delivery', () => {
  it('costs nothing at exactly 900', () => {
    const result = calculateDeliveryCost(input({ subtotal: 900 }));

    expect(result.status).toBe('free');
    expect(result.deliveryCost).toBe(0);
    expect(result.total).toBe(900);
  });

  it('stays free above the threshold', () => {
    const result = calculateDeliveryCost(input({ subtotal: 1200 }));

    expect(result.status).toBe('free');
    expect(result.deliveryCost).toBe(0);
    expect(result.total).toBe(1200);
    expect(result.missingToMinimum).toBe(0);
  });
});
