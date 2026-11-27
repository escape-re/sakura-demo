/**
 * One normalized menu built from the immutable snapshot `raw/final_menu.json`.
 *
 * Normalization runs once at import time: categories, subcategories, ids,
 * prices, weights, counts and cleaned descriptions. Components never read the
 * snapshot directly and never duplicate menu data.
 */

import rawSnapshot from '../../raw/final_menu.json';
import { cleanDescription } from './description';
import { resolveMenuItemPhoto } from './photos';
import { buildMenuItemId } from './slug';
import type {
  MenuCategory,
  MenuCategoryId,
  MenuItem,
  MenuSubcategory,
  RawMenuItem,
  ResolvedMenuRoute,
} from './types';

/** Category and subcategory structure from the spec, in source order. */
export const MENU_CATEGORIES: readonly MenuCategory[] = [
  {
    id: 'sushi',
    label: 'Суши',
    source: 'СУШИ',
    subcategories: [],
  },
  {
    id: 'rolls',
    label: 'Роллы',
    source: 'РОЛЛЫ',
    subcategories: [
      { id: 'klassicheskie', label: 'Классические', source: 'klassicheskie' },
      { id: 'slozhnye', label: 'Сложные', source: 'slozhnye' },
      { id: 'zharenye', label: 'Жареные', source: 'zharenye' },
      { id: 'zapechenye', label: 'Запечённые', source: 'zapechenye' },
    ],
  },
  {
    id: 'sets',
    label: 'Сеты',
    source: 'СЕТЫ',
    subcategories: [],
  },
];

/** Untouched rows of the snapshot; exported for integrity tests and tooling. */
export const rawMenuSnapshot: readonly RawMenuItem[] = rawSnapshot;

function parseRequiredInteger(value: string, field: string, row: number): number {
  const normalized = value.replace(/\s+/gu, '');
  const parsed = Number(normalized);

  if (normalized === '' || !Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Menu snapshot row ${row}: ${field} must be a positive integer, got "${value}".`);
  }

  return parsed;
}

function parseOptionalInteger(value: string, field: string, row: number): number | null {
  return value.replace(/\s+/gu, '') === '' ? null : parseRequiredInteger(value, field, row);
}

function findCategoryBySource(source: string): MenuCategory | undefined {
  return MENU_CATEGORIES.find((category) => category.source === source);
}

function resolveSubcategory(
  raw: RawMenuItem,
  category: MenuCategory,
  row: number,
): MenuSubcategory | null {
  const source = raw.seg.trim();
  if (source === '') {
    return null;
  }

  const subcategory = category.subcategories.find((candidate) => candidate.source === source);
  if (subcategory === undefined) {
    throw new Error(
      `Menu snapshot row ${row}: category "${category.id}" has no subcategory "${source}".`,
    );
  }

  return subcategory;
}

/**
 * Normalizes raw snapshot rows. Ids are unique per call: a repeated base slug
 * gets a deterministic `-2`, `-3`, ... suffix in source order.
 */
export function normalizeMenu(rawItems: readonly RawMenuItem[]): MenuItem[] {
  const occurrences = new Map<string, number>();

  return rawItems.map((raw, row) => {
    const category = findCategoryBySource(raw.cat);
    if (category === undefined) {
      throw new Error(`Menu snapshot row ${row}: unknown category "${raw.cat}".`);
    }

    const subcategory = resolveSubcategory(raw, category, row);
    const price = parseRequiredInteger(raw.price, 'price', row);
    const weight = parseOptionalInteger(raw.weight, 'weight', row);
    const count = parseOptionalInteger(raw.count, 'count', row);

    const baseId = buildMenuItemId(category.id, subcategory?.id ?? null, raw.name);
    const occurrence = (occurrences.get(baseId) ?? 0) + 1;
    occurrences.set(baseId, occurrence);
    const id = occurrence === 1 ? baseId : `${baseId}-${occurrence}`;

    return {
      id,
      category: category.id,
      subcategory: subcategory?.id ?? null,
      name: raw.name,
      price,
      weight,
      count,
      description: cleanDescription(raw.name, raw.text),
      photo: resolveMenuItemPhoto({ id }),
    };
  });
}

/** The single menu used by every screen. */
export const menuItems: readonly MenuItem[] = normalizeMenu(rawMenuSnapshot);

export const MENU_TOTAL_COUNT = menuItems.length;

/** All items of one category in snapshot order; home screens slice this list. */
export function menuItemsByCategory(categoryId: MenuCategoryId): readonly MenuItem[] {
  return menuItems.filter((item) => item.category === categoryId);
}

/**
 * Resolves route params to a category or subcategory view. Unknown categories,
 * unknown subcategories and subcategories on sushi/sets all yield `null`, which
 * the page turns into the shared 404 screen.
 */
export function resolveMenuRoute(
  categoryId: string | undefined,
  subcategoryId: string | undefined,
): ResolvedMenuRoute | null {
  const category = MENU_CATEGORIES.find((candidate) => candidate.id === categoryId);
  if (category === undefined) {
    return null;
  }

  let subcategory: MenuSubcategory | null = null;
  if (subcategoryId !== undefined) {
    const found = category.subcategories.find((candidate) => candidate.id === subcategoryId);
    if (found === undefined) {
      return null;
    }
    subcategory = found;
  }

  const items = menuItems.filter(
    (item) =>
      item.category === category.id &&
      (subcategory === null || item.subcategory === subcategory.id),
  );

  return { category, subcategory, items };
}
