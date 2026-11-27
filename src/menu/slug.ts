/** Stable transliterated ids for menu items. */

import type { MenuCategoryId, MenuSubcategoryId } from './types';

const TRANSLITERATION: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

/** Lowercase Latin slug from a Russian name; spaces and punctuation become hyphens. */
export function transliterate(value: string): string {
  let result = '';

  for (const character of value.toLowerCase()) {
    result += TRANSLITERATION[character] ?? character;
  }

  return result.replace(/[^a-z0-9]+/gu, '-').replace(/^-+|-+$/gu, '');
}

/**
 * Base id before collision handling. The category and subcategory make ids
 * unambiguous even when the same dish name appears in two sections.
 */
export function buildMenuItemId(
  category: MenuCategoryId,
  subcategory: MenuSubcategoryId | null,
  name: string,
): string {
  const slug = transliterate(name) || 'item';
  const prefix = subcategory === null ? category : `${category}-${subcategory}`;

  return `${prefix}-${slug}`;
}
