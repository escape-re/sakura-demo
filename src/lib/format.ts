/** Display formatting shared by menu screens; all values are integer rubles or grams. */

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

/** Russian plural for the number of menu items: `7 позиций`, `21 позиция`. */
export function formatPositionCount(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;

  let word = 'позиций';
  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) {
      word = 'позиция';
    } else if (mod10 >= 2 && mod10 <= 4) {
      word = 'позиции';
    }
  }

  return `${count} ${word}`;
}

/** `+79064032868` → `+7 906 403-28-68`; unexpected input is returned unchanged. */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/gu, '');

  if (digits.length !== 11 || !digits.startsWith('7')) {
    return phone;
  }

  return `+7 ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}
