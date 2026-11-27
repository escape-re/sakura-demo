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

function formatZoneSurcharge(surcharge: number): string {
  return surcharge === 0 ? 'без надбавки' : formatRubles(surcharge);
}

/**
 * Delivery and pickup terms for content screens. Zone surcharges disappear with
 * the zones flag, matching the checkout rule that delivery is then free.
 */
export function describeDeliveryTerms(config: SiteConfig): DeliveryTerms {
  const { brand, money, features } = config;
  const expectedTime = formatExpectedTime(config);
  const delivery: string[] = [
    `Доставка по городу ${brand.city}.`,
    `Минимальный заказ — ${formatRubles(money.minimumOrder)}.`,
    `Доставка бесплатна при заказе от ${formatRubles(money.freeDeliveryThreshold)}.`,
  ];

  if (features.deliveryZones) {
    const zones = money.deliveryZones
      .map((zone) => `${zone.label} — ${formatZoneSurcharge(zone.surcharge)}`)
      .join(', ');
    delivery.push(`Надбавки по зонам доставки: ${zones}.`);
  } else {
    delivery.push('Доставка по городу бесплатная, зоны доставки не выбираются.');
  }

  delivery.push(`Ожидаемое время — ${expectedTime}.`);

  return {
    expectedTime,
    delivery,
    pickup: [
      `Самовывоз по адресу: ${brand.address}.`,
      'Самовывоз без минимального заказа и без надбавки.',
    ],
  };
}
