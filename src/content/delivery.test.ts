// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { presets } from '../config/site';
import { describeDeliveryTerms, formatExpectedTime } from './delivery';

describe('delivery terms', () => {
  it('states the fixed city fee and the free threshold', () => {
    const terms = describeDeliveryTerms(presets.full);

    expect(terms.delivery).toEqual([
      'Доставка по городу — 50 ₽, бесплатно от 900 ₽.',
      'Минимальный заказ — 300 ₽.',
      'Ожидаемое время — 40–70 минут.',
    ]);
  });

  it('keeps the pickup terms free of the minimum order and surcharge', () => {
    const terms = describeDeliveryTerms(presets.full);

    expect(terms.delivery.join(' ')).not.toMatch(/микрорайон|центр|дальние/iu);
    expect(terms.pickup).toEqual([
      `Самовывоз по адресу: ${presets.full.brand.address}.`,
      'Самовывоз без минимального заказа и без надбавки.',
    ]);
  });

  it('reads the equal terms for both presets', () => {
    for (const config of [presets.full, presets['phone-only']]) {
      const terms = describeDeliveryTerms(config);

      expect(terms.delivery.join(' ')).not.toMatch(/зон/iu);
      expect(formatExpectedTime(config)).toBe('40–70 минут');
    }
  });
});
