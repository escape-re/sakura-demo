import type { SiteConfig } from './site';

/**
 * Human-readable config validation. Runs at startup (main.tsx) and in tests so
 * a broken config never turns the demo into a white screen.
 */
export class ConfigValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Демо не может запуститься: в конфигурации сайта есть ошибки.\n- ${issues.join('\n- ')}`);
    this.name = 'ConfigValidationError';
    this.issues = issues;
  }
}

function isFilled(value: string): boolean {
  return value.trim().length > 0;
}

/** Returns a list of human-readable problems; an empty list means the config is valid. */
export function validateSiteConfig(config: SiteConfig): string[] {
  const issues: string[] = [];
  const { brand, money, features } = config;

  if (!isFilled(brand.name)) {
    issues.push('Не заполнено название бренда (brand.name).');
  }
  if (!isFilled(brand.address)) {
    issues.push('Не заполнен адрес (brand.address).');
  }
  if (!isFilled(brand.hours)) {
    issues.push('Не заполнены часы работы (brand.hours).');
  }
  if (!isFilled(brand.city)) {
    issues.push('Не заполнен город (brand.city).');
  }

  if (brand.phones.length === 0) {
    issues.push('Добавьте хотя бы один телефон (brand.phones).');
  } else {
    for (const phone of brand.phones) {
      if (!isFilled(phone.label) || !isFilled(phone.tel)) {
        issues.push('Телефон должен содержать подпись и tel-ссылку (brand.phones).');
      }
    }
  }

  const { minMinutes, maxMinutes } = brand.expectedTime;
  if (
    !Number.isInteger(minMinutes) ||
    !Number.isInteger(maxMinutes) ||
    minMinutes <= 0 ||
    maxMinutes < minMinutes
  ) {
    issues.push('Ожидаемое время должно быть положительным интервалом в минутах (brand.expectedTime).');
  }

  if (!Number.isInteger(money.minimumOrder) || money.minimumOrder <= 0) {
    issues.push('Минимальный заказ должен быть больше нуля (money.minimumOrder).');
  }
  if (
    !Number.isInteger(money.freeDeliveryThreshold) ||
    money.freeDeliveryThreshold < money.minimumOrder
  ) {
    issues.push(
      'Порог бесплатной доставки не может быть меньше минимального заказа (money.freeDeliveryThreshold).',
    );
  }

  const seenZoneIds = new Set<string>();
  for (const zone of money.deliveryZones) {
    if (!isFilled(zone.id)) {
      issues.push('У зоны доставки должен быть идентификатор (money.deliveryZones).');
    } else if (seenZoneIds.has(zone.id)) {
      issues.push(`Идентификатор зоны доставки повторяется: ${zone.id} (money.deliveryZones).`);
    } else {
      seenZoneIds.add(zone.id);
    }
    if (!isFilled(zone.label)) {
      issues.push(`У зоны доставки не заполнено название: ${zone.id || 'без id'} (money.deliveryZones).`);
    }
    if (!Number.isInteger(zone.surcharge) || zone.surcharge < 0) {
      issues.push(
        `Надбавка зоны доставки не может быть отрицательной: ${zone.label || zone.id} (money.deliveryZones).`,
      );
    }
  }
  if (features.deliveryZones && money.deliveryZones.length === 0) {
    issues.push('При включённых зонах доставки нужна хотя бы одна зона (money.deliveryZones).');
  }

  if (features.orderMode === 'phone-only') {
    if (features.onlinePayment) {
      issues.push('В режиме заказа по телефону онлайн-оплата недоступна (features.onlinePayment).');
    }
    if (features.deliveryZones) {
      issues.push('В режиме заказа по телефону зоны доставки недоступны (features.deliveryZones).');
    }
    if (features.demoAdmin) {
      issues.push('В режиме заказа по телефону демо-админка недоступна (features.demoAdmin).');
    }
    if (!features.reviews) {
      issues.push(
        'В режиме заказа по телефону отзывы должны быть включены: это часть состава пресета (features.reviews).',
      );
    }
  }

  if (config.metrikaId !== '' && !/^\d+$/.test(config.metrikaId)) {
    issues.push('ID Яндекс.Метрики должен быть пустым или числом (metrikaId).');
  }
  if (!isFilled(config.menuSnapshotDate)) {
    issues.push('Не указана дата снимка меню (menuSnapshotDate).');
  }

  return issues;
}

/** Throws {@link ConfigValidationError} for an invalid config. */
export function assertValidSiteConfig(config: SiteConfig): void {
  const issues = validateSiteConfig(config);
  if (issues.length > 0) {
    throw new ConfigValidationError(issues);
  }
}
