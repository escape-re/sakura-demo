/** Display formatting shared by menu, delivery and order screens. */

/** `1355` → `1 355` (space between digit groups). */
function formatGrouped(value: number): string {
  return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/gu, ' ');
}

/** `1355` → `1 355 ₽` (space between digit groups, no kopecks). */
export function formatRubles(value: number): string {
  return `${formatGrouped(value)} ₽`;
}

/** `170` → `170 г`; callers omit the weight when it is `null`. */
export function formatWeight(grams: number): string {
  return `${formatGrouped(grams)} г`;
}

/** `18` → `18 шт.`; callers omit the count when it is `null`. */
export function formatCount(pieces: number): string {
  return `${formatGrouped(pieces)} шт.`;
}

/** Weight and count parts of an item card; missing values are omitted. */
export function itemMetaParts(
  weight: number | null,
  count: number | null,
): readonly string[] {
  return [
    weight === null ? null : formatWeight(weight),
    count === null ? null : formatCount(count),
  ].filter((part): part is string => part !== null);
}

/** `170 г · 8 шт.` in card order, or an empty string when both are missing. */
export function formatItemMeta(weight: number | null, count: number | null): string {
  return itemMetaParts(weight, count).join(' · ');
}

/**
 * Russian plural after a number: `formatCountNoun(21, ['позиция', 'позиции',
 * 'позиций'])` → `21 позиция`. Forms are one, few (2–4) and many.
 */
export function formatCountNoun(
  count: number,
  forms: readonly [string, string, string],
): string {
  const mod100 = count % 100;
  const mod10 = count % 10;

  let word = forms[2];
  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) {
      word = forms[0];
    } else if (mod10 >= 2 && mod10 <= 4) {
      word = forms[1];
    }
  }

  return `${count} ${word}`;
}

/** Russian plural for the number of menu items: `7 позиций`, `21 позиция`. */
export function formatPositionCount(count: number): string {
  return formatCountNoun(count, ['позиция', 'позиции', 'позиций']);
}

/**
 * `+79064032868` → `+7 906 403-28-68` for the screens that show a stored
 * phone; unexpected input is returned unchanged. Input masking is
 * `formatPhoneForInput`.
 */
export function formatPhoneForDisplay(phone: string): string {
  const digits = phone.replace(/\D/gu, '');

  if (digits.length !== 11 || !digits.startsWith('7')) {
    return phone;
  }

  return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

/**
 * Masks phone input as `+7 (906) 403-28-68` while the visitor types or pastes.
 *
 * Only digits survive; a leading `8` becomes the country code and a number
 * without one gains `+7`. The mask grows with the entered digits and never
 * exceeds eleven of them. Orders store the normalized `+79064032868`; this
 * formatter is for the field only.
 */
export function formatPhoneForInput(value: string): string {
  const digits = value.replace(/\D/gu, '');

  if (digits === '') {
    return '';
  }

  const withCountryCode = digits.startsWith('8') ? `7${digits.slice(1)}` : digits;
  const normalized = withCountryCode.startsWith('7') ? withCountryCode : `7${withCountryCode}`;
  const subscriber = normalized.slice(1, 11);

  let masked = '+7';
  if (subscriber.length > 0) {
    masked += ` (${subscriber.slice(0, 3)}`;
  }
  if (subscriber.length > 3) {
    masked += `) ${subscriber.slice(3, 6)}`;
  }
  if (subscriber.length > 6) {
    masked += `-${subscriber.slice(6, 8)}`;
  }
  if (subscriber.length > 8) {
    masked += `-${subscriber.slice(8, 10)}`;
  }

  return masked;
}
