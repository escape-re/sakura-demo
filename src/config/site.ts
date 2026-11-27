/**
 * Single typed site config (ADR-0002).
 *
 * Brand data, money rules and feature flags live here. Components read the
 * config through props and must not contain hardcoded brand names, phones or
 * delivery prices.
 */

export type OrderMode = 'cart' | 'phone-only';

export interface PhoneLink {
  readonly label: string;
  readonly tel: string;
}

export interface ExpectedTime {
  readonly minMinutes: number;
  readonly maxMinutes: number;
}

export interface BrandConfig {
  readonly name: string;
  readonly city: string;
  readonly address: string;
  readonly phones: readonly PhoneLink[];
  readonly hours: string;
  readonly expectedTime: ExpectedTime;
  readonly mapUrl: string;
}

export interface DeliveryZone {
  readonly id: string;
  readonly label: string;
  readonly surcharge: number;
}

export interface MoneyConfig {
  readonly minimumOrder: number;
  readonly freeDeliveryThreshold: number;
  readonly deliveryZones: readonly DeliveryZone[];
}

export interface FeatureFlags {
  /** `cart` runs the online scenario, `phone-only` leaves only calls and content. */
  readonly orderMode: OrderMode;
  readonly onlinePayment: boolean;
  readonly deliveryZones: boolean;
  readonly reviews: boolean;
  readonly demoAdmin: boolean;
}

export interface SiteConfig {
  readonly brand: BrandConfig;
  readonly money: MoneyConfig;
  readonly features: FeatureFlags;
  /** Yandex Metrika counter id; an empty string keeps analytics off. */
  readonly metrikaId: string;
  /** Date of the menu snapshot shown in the footer, `DD.MM.YYYY`. */
  readonly menuSnapshotDate: string;
}

export const MENU_SNAPSHOT_DATE = '27.11.2026';
export const METRIKA_ID = '';

const brand: BrandConfig = {
  name: 'Сакура',
  city: 'Камышин',
  address: 'г. Камышин, ул. 5 МКР, д. 52а',
  phones: [
    { label: '+7 906 403-28-68', tel: '+79064032868' },
    { label: '+7 937 735-85-85', tel: '+79377358585' },
  ],
  hours: 'пн–вс 10:00–22:00',
  expectedTime: { minMinutes: 40, maxMinutes: 70 },
  mapUrl: 'https://yandex.ru/maps/?pt=45.361653,50.091217&z=17&l=map',
};

const money: MoneyConfig = {
  minimumOrder: 300,
  freeDeliveryThreshold: 900,
  deliveryZones: [
    { id: 'mkr5', label: '5-й микрорайон', surcharge: 0 },
    { id: 'center', label: 'Центр', surcharge: 50 },
    { id: 'remote', label: 'Дальние адреса', surcharge: 100 },
  ],
};

export const fullPreset: SiteConfig = {
  brand,
  money,
  features: {
    orderMode: 'cart',
    onlinePayment: true,
    deliveryZones: true,
    reviews: true,
    demoAdmin: true,
  },
  metrikaId: METRIKA_ID,
  menuSnapshotDate: MENU_SNAPSHOT_DATE,
};

export const phoneOnlyPreset: SiteConfig = {
  brand,
  money,
  features: {
    orderMode: 'phone-only',
    onlinePayment: false,
    deliveryZones: false,
    reviews: true,
    demoAdmin: false,
  },
  metrikaId: METRIKA_ID,
  menuSnapshotDate: MENU_SNAPSHOT_DATE,
};

export type PresetName = 'full' | 'phone-only';

export const presets = {
  full: fullPreset,
  'phone-only': phoneOnlyPreset,
} satisfies Record<PresetName, SiteConfig>;

/** Switch the whole demo scenario here: one line, then rebuild. */
export const activePresetName: PresetName = 'full';
export const activeConfig: SiteConfig = presets[activePresetName];
