/**
 * Human-readable delivery and pickup terms derived from the site config.
 *
 * Content pages and the home page read the same rules as checkout, so money
 * values and feature flags are never duplicated in components.
 */

import type { SiteConfig } from '../config/site';
import { formatRubles } from '../lib/format';

export interface DeliveryTerms {
  /** `40–70 минут` from `brand.expectedTime`. */
  readonly expectedTime: string;
  readonly delivery: readonly string[];
  readonly pickup: readonly string[];
}

/** `40–70 минут` from the configured expected-time interval. */
export function formatExpectedTime(config: SiteConfig): string {
  const { minMinutes, maxMinutes } = config.brand.expectedTime;

  return `${minMinutes}–${maxMinutes} минут`;
}

/**
 * Delivery and pickup terms for content screens. City delivery has one fixed
 * fee below the free-delivery threshold; no zone list is shown anywhere.
 */
export function describeDeliveryTerms(config: SiteConfig): DeliveryTerms {
  const { brand, money } = config;
  const expectedTime = formatExpectedTime(config);

  return {
    expectedTime,
    delivery: [
      `Доставка по городу — ${formatRubles(money.cityDeliveryFee)}, бесплатно от ${formatRubles(money.freeDeliveryThreshold)}.`,
      `Минимальный заказ — ${formatRubles(money.minimumOrder)}.`,
      `Ожидаемое время — ${expectedTime}.`,
    ],
    pickup: [
      `Самовывоз по адресу: ${brand.address}.`,
      'Самовывоз без минимального заказа и без надбавки.',
    ],
  };
}
