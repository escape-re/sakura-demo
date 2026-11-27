/**
 * Description cleaning for the menu snapshot.
 *
 * The source descriptions repeat the item name and end with a weight, a count
 * and a price (`... 170гр. 250 р.`). Cleaning removes exactly those fragments,
 * normalizes whitespace and keeps the original wording. When nothing readable
 * is left, the description becomes `null` instead of an invented composition.
 *
 * Some snapshot rows have typos in the leading name (`Калифорния с Лососсем`
 * versus `Калифорния с Лососем`) and malformed numbers (`13 0 р.`), so the name
 * match is fuzzy and the tail patterns accept spaces inside digits.
 */

const PRICE_TAIL = /[\d\s]+\s*(?:₽|р\.?)\s*$/iu;
const WEIGHT_TAIL = /[\d\s]+\s*(?:гр\.?|г\.?)\s*$/iu;
const COUNT_TAIL = /[\d\s]+\s*шт\.?\s*$/iu;
const LEADING_SEPARATORS = /^[\s,.;:–—-]+/u;
const TRAILING_SEPARATORS = /[\s,.;:–—-]+$/u;
const LETTER = /\p{L}/u;
const ALPHANUMERIC = /[\p{L}\p{N}]/u;

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

function skeleton(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/gu, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) {
    return 3;
  }

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

  for (let i = 1; i <= a.length; i += 1) {
    const current: number[] = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitution = previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min(previous[j]! + 1, current[j - 1]! + 1, substitution));
    }
    previous = current;
  }

  return previous[b.length]!;
}

/**
 * Removes the item name at the start of the description, tolerating a single
 * typo in longer names and spacing differences inside hyphenated words. When no
 * confident match exists the text is returned unchanged rather than truncated.
 */
function stripLeadingName(text: string, name: string): string {
  const target = skeleton(name);
  if (target.length === 0) {
    return text;
  }

  const tolerance = target.length < 8 ? 0 : 1;
  const minLength = Math.max(0, target.length - 2);
  const maxLength = target.length + 2;

  let best: { readonly distance: number; readonly end: number } | null = null;
  let accumulated = '';

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]!;
    if (ALPHANUMERIC.test(character)) {
      accumulated += character.toLowerCase().replace(/ё/gu, 'е');
    }

    if (accumulated.length < minLength || accumulated.length > maxLength) {
      continue;
    }

    const next = text[index + 1];
    const atWordBoundary = next === undefined || !ALPHANUMERIC.test(next);
    if (!atWordBoundary) {
      continue;
    }

    const distance = editDistance(accumulated, target);
    if (distance > tolerance) {
      continue;
    }

    if (
      best === null ||
      distance < best.distance ||
      (distance === best.distance && accumulated.length === target.length)
    ) {
      best = { distance, end: index };
    }
  }

  return best === null ? text : text.slice(best.end + 1);
}

/** Cleans one snapshot description; returns `null` when the result is unusable. */
export function cleanDescription(name: string, text: string): string | null {
  let result = normalizeWhitespace(text);
  if (result.length === 0) {
    return null;
  }

  result = stripLeadingName(result, name);
  result = result.replace(LEADING_SEPARATORS, '');
  result = result.replace(PRICE_TAIL, '');
  result = result.replace(WEIGHT_TAIL, '');
  result = result.replace(COUNT_TAIL, '');
  result = result.replace(TRAILING_SEPARATORS, '');
  result = normalizeWhitespace(result);

  return result.length === 0 || !LETTER.test(result) ? null : result;
}
