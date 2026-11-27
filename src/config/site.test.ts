// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  type BrandConfig,
  type FeatureFlags,
  type MoneyConfig,
  type SiteConfig,
  activeConfig,
  activePresetName,
  presets,
} from './site';
import { ConfigValidationError, assertValidSiteConfig, validateSiteConfig } from './validate';

interface ConfigPatch {
  brand?: Partial<BrandConfig>;
  money?: Partial<MoneyConfig>;
  features?: Partial<FeatureFlags>;
  metrikaId?: string;
  menuSnapshotDate?: string;
}

function patchConfig(patch: ConfigPatch): SiteConfig {
  const base = presets.full;

  return {
    ...base,
    brand: { ...base.brand, ...patch.brand },
    money: { ...base.money, ...patch.money },
    features: { ...base.features, ...patch.features },
    metrikaId: patch.metrikaId ?? base.metrikaId,
    menuSnapshotDate: patch.menuSnapshotDate ?? base.menuSnapshotDate,
  };
}

const zone = (id: string, surcharge: number) => ({ id, label: `Зона ${id}`, surcharge });

describe('site config presets', () => {
  it('validates the full preset', () => {
    expect(validateSiteConfig(presets.full)).toEqual([]);
    expect(() => assertValidSiteConfig(presets.full)).not.toThrow();
  });

  it('validates the phone-only preset', () => {
    expect(validateSiteConfig(presets['phone-only'])).toEqual([]);
    expect(() => assertValidSiteConfig(presets['phone-only'])).not.toThrow();
  });

  it('keeps the documented composition of both presets', () => {
    expect(presets.full.features).toEqual({
      orderMode: 'cart',
      onlinePayment: true,
      deliveryZones: true,
      reviews: true,
      demoAdmin: true,
    });
    expect(presets['phone-only'].features).toEqual({
      orderMode: 'phone-only',
      onlinePayment: false,
      deliveryZones: false,
      reviews: true,
      demoAdmin: false,
    });
  });

  it('keeps the money rules from the brief', () => {
    expect(presets.full.money.minimumOrder).toBe(300);
    expect(presets.full.money.freeDeliveryThreshold).toBe(900);
    expect(presets.full.money.deliveryZones.map((item) => item.surcharge)).toEqual([0, 50, 100]);
    expect(new Set(presets.full.money.deliveryZones.map((item) => item.id)).size).toBe(
      presets.full.money.deliveryZones.length,
    );
  });

  it('keeps the snapshot date and an empty Metrika id by default', () => {
    expect(presets.full.menuSnapshotDate).toBe('27.11.2026');
    expect(presets.full.metrikaId).toBe('');
  });

  it('selects the active preset in one place', () => {
    expect(activePresetName).toBe('full');
    expect(activeConfig).toBe(presets.full);
  });
});

describe('site config validation', () => {
  const invalidFixtures: ReadonlyArray<{ name: string; config: SiteConfig; message: RegExp }> = [
    {
      name: 'an empty brand name',
      config: patchConfig({ brand: { name: '   ' } }),
      message: /название/i,
    },
    {
      name: 'an empty address',
      config: patchConfig({ brand: { address: '' } }),
      message: /адрес/i,
    },
    {
      name: 'empty opening hours',
      config: patchConfig({ brand: { hours: ' ' } }),
      message: /часы/i,
    },
    {
      name: 'no phones',
      config: patchConfig({ brand: { phones: [] } }),
      message: /телефон/i,
    },
    {
      name: 'a reversed expected-time interval',
      config: patchConfig({ brand: { expectedTime: { minMinutes: 70, maxMinutes: 40 } } }),
      message: /время/i,
    },
    {
      name: 'a zero expected-time interval',
      config: patchConfig({ brand: { expectedTime: { minMinutes: 0, maxMinutes: 0 } } }),
      message: /время/i,
    },
    {
      name: 'a non-positive minimum order',
      config: patchConfig({ money: { minimumOrder: 0 } }),
      message: /минимальный заказ/i,
    },
    {
      name: 'a free-delivery threshold below the minimum order',
      config: patchConfig({ money: { freeDeliveryThreshold: 299 } }),
      message: /порог бесплатной доставки/i,
    },
    {
      name: 'duplicate delivery zone ids',
      config: patchConfig({ money: { deliveryZones: [zone('center', 0), zone('center', 50)] } }),
      message: /идентификатор зоны доставки повторяется/i,
    },
    {
      name: 'a negative delivery zone surcharge',
      config: patchConfig({ money: { deliveryZones: [zone('center', -10)] } }),
      message: /надбавка.*отрицательной/i,
    },
    {
      name: 'online payment in phone-only mode',
      config: patchConfig({
        features: { orderMode: 'phone-only', onlinePayment: true },
      }),
      message: /онлайн-оплата/i,
    },
    {
      name: 'delivery zones in phone-only mode',
      config: patchConfig({
        features: { orderMode: 'phone-only', deliveryZones: true },
      }),
      message: /зоны доставки/i,
    },
    {
      name: 'the demo admin in phone-only mode',
      config: patchConfig({
        features: { orderMode: 'phone-only', demoAdmin: true },
      }),
      message: /демо-админка/i,
    },
    {
      name: 'reviews off in phone-only mode',
      config: patchConfig({
        features: { orderMode: 'phone-only', reviews: false },
      }),
      message: /отзывы/i,
    },
    {
      name: 'a non-numeric Metrika id',
      config: patchConfig({ metrikaId: 'metrika' }),
      message: /метрик/i,
    },
  ];

  it.each(invalidFixtures)('rejects $name with a clear message', ({ config, message }) => {
    expect(validateSiteConfig(config).length).toBeGreaterThan(0);
    expect(() => assertValidSiteConfig(config)).toThrow(ConfigValidationError);
    expect(() => assertValidSiteConfig(config)).toThrow(message);
  });

  it('accepts a numeric Metrika id', () => {
    expect(validateSiteConfig(patchConfig({ metrikaId: '12345678' }))).toEqual([]);
  });

  it('reports several problems at once', () => {
    const issues = validateSiteConfig(
      patchConfig({ brand: { name: '', address: '' }, money: { minimumOrder: 0 } }),
    );

    expect(issues.length).toBeGreaterThanOrEqual(3);
    expect(issues.join('\n')).toMatch(/название/i);
    expect(issues.join('\n')).toMatch(/адрес/i);
    expect(issues.join('\n')).toMatch(/минимальный заказ/i);
  });
});
