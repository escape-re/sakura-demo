// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { calculateDeliveryCost, type DeliveryCostInput } from './delivery';

function input(patch: Partial<DeliveryCostInput> = {}): DeliveryCostInput {
  return {
    fulfillment: 'delivery',
    subtotal: 300,
    zoneSurcharge: 50,
    zonesEnabled: true,
    rules: { minimumOrder: 300, freeDeliveryThreshold: 900 },
    ...patch,
  };
}

describe('pickup', () => {
  it('costs nothing and ignores the minimum order and the zone surcharge', () => {
    const result = calculateDeliveryCost(
      input({ fulfillment: 'pickup', subtotal: 0, zoneSurcharge: 100 }),
    );

    expect(result.status).toBe('pickup');
    expect(result.deliveryCost).toBe(0);
    expect(result.total).toBe(0);
    expect(result.missingToMinimum).toBe(0);
  });

  it('lets a pickup order below the minimum through at its subtotal', () => {
    const result = calculateDeliveryCost(
      input({ fulfillment: 'pickup', subtotal: 250, zoneSurcharge: 100 }),
    );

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

  it('starts calculating at exactly 300', () => {
    const result = calculateDeliveryCost(input({ subtotal: 300, zoneSurcharge: 50 }));

    expect(result.status).toBe('surcharge');
    expect(result.deliveryCost).toBe(50);
    expect(result.total).toBe(350);
    expect(result.missingToMinimum).toBe(0);
  });
});

describe('delivery zone surcharges', () => {
  it.each([
    [0, 300, 300],
    [50, 300, 350],
    [100, 300, 400],
    [100, 899, 999],
  ])('adds a %i ₽ surcharge to the %i ₽ order', (surcharge, subtotal, total) => {
    const result = calculateDeliveryCost(input({ subtotal, zoneSurcharge: surcharge }));

    expect(result.status).toBe('surcharge');
    expect(result.deliveryCost).toBe(surcharge);
    expect(result.total).toBe(total);
  });

  it('asks for a zone before calculating a chargeable delivery', () => {
    const result = calculateDeliveryCost(input({ subtotal: 500, zoneSurcharge: null }));

    expect(result.status).toBe('zone-required');
    expect(result.deliveryCost).toBeNull();
    expect(result.total).toBe(500);
  });
});

describe('free delivery', () => {
  it('waives the zone surcharge at exactly 900', () => {
    const result = calculateDeliveryCost(input({ subtotal: 900, zoneSurcharge: 100 }));

    expect(result.status).toBe('free');
    expect(result.deliveryCost).toBe(0);
    expect(result.total).toBe(900);
  });

  it('does not need a zone above the threshold', () => {
    const result = calculateDeliveryCost(input({ subtotal: 1200, zoneSurcharge: null }));

    expect(result.status).toBe('free');
    expect(result.deliveryCost).toBe(0);
  });
});

describe('delivery zones flag off', () => {
  it('makes delivery free while the minimum order still applies', () => {
    const free = calculateDeliveryCost(
      input({ zonesEnabled: false, subtotal: 300, zoneSurcharge: 100 }),
    );
    const blocked = calculateDeliveryCost(input({ zonesEnabled: false, subtotal: 299 }));

    expect(free.status).toBe('free');
    expect(free.deliveryCost).toBe(0);
    expect(free.total).toBe(300);
    expect(blocked.status).toBe('below-minimum');
    expect(blocked.missingToMinimum).toBe(1);
  });
});
