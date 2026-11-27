// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  MENU_CATEGORIES,
  MENU_TOTAL_COUNT,
  menuItems,
  normalizeMenu,
  rawMenuSnapshot,
  resolveMenuRoute,
  type MenuItem,
  type RawMenuItem,
} from './index';

function rawItem(overrides: Partial<RawMenuItem> = {}): RawMenuItem {
  return {
    cat: 'СУШИ',
    seg: '',
    name: 'Тест',
    price: '100',
    weight: '50',
    count: '',
    text: 'Тест Рис, сыр. 50гр. 100 р.',
    ...overrides,
  };
}

function itemsOf(category: MenuItem['category']): MenuItem[] {
  return menuItems.filter((item) => item.category === category);
}

function rawInteger(value: string): number | null {
  const normalized = value.replace(/\s+/gu, '');
  return normalized === '' ? null : Number(normalized);
}

describe('menu snapshot integrity', () => {
  it('normalizes the 143-item snapshot', () => {
    expect(rawMenuSnapshot).toHaveLength(143);
    expect(menuItems).toHaveLength(143);
    expect(MENU_TOTAL_COUNT).toBe(143);
  });

  it('keeps the 7 / 97 / 39 category split', () => {
    expect(itemsOf('sushi')).toHaveLength(7);
    expect(itemsOf('rolls')).toHaveLength(97);
    expect(itemsOf('sets')).toHaveLength(39);
  });

  it('keeps the 14 / 51 / 18 / 14 rolls split', () => {
    const count = (subcategory: string) =>
      menuItems.filter((item) => item.category === 'rolls' && item.subcategory === subcategory).length;

    expect(count('klassicheskie')).toBe(14);
    expect(count('slozhnye')).toBe(51);
    expect(count('zharenye')).toBe(18);
    expect(count('zapechenye')).toBe(14);
  });

  it('uses the documented category and subcategory labels and slugs', () => {
    expect(
      MENU_CATEGORIES.map(({ id, label }) => ({ id, label })),
    ).toEqual([
      { id: 'sushi', label: 'Суши' },
      { id: 'rolls', label: 'Роллы' },
      { id: 'sets', label: 'Сеты' },
    ]);
    expect(
      MENU_CATEGORIES.map((category) => ({
        id: category.id,
        subcategories: category.subcategories.map(({ id, label }) => ({ id, label })),
      })),
    ).toEqual([
      { id: 'sushi', subcategories: [] },
      {
        id: 'rolls',
        subcategories: [
          { id: 'klassicheskie', label: 'Классические' },
          { id: 'slozhnye', label: 'Сложные' },
          { id: 'zharenye', label: 'Жареные' },
          { id: 'zapechenye', label: 'Запечённые' },
        ],
      },
      { id: 'sets', subcategories: [] },
    ]);
  });

  it('has unique ids', () => {
    const ids = menuItems.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('builds ids from a stable transliteration of category, subcategory and name', () => {
    const idByName = new Map(menuItems.map((item) => [`${item.category}:${item.name}`, item.id]));

    expect(idByName.get('sushi:Чука салат')).toBe('sushi-chuka-salat');
    expect(idByName.get('rolls:Альбинос')).toBe('rolls-klassicheskie-albinos');
    expect(idByName.get('rolls:Рок-н-Ролл')).toBe('rolls-slozhnye-rok-n-roll');
    expect(idByName.get('rolls:Нью-йорк')).toBe('rolls-slozhnye-nyu-york');
    expect(idByName.get('rolls:Креветки в темпуре')).toBe('rolls-zharenye-krevetki-v-tempure');
    expect(idByName.get('sets:Сет №1')).toBe('sets-set-1');
    expect(idByName.get('sets:CRAZY')).toBe('sets-crazy');
  });

  it('keeps ids stable across repeated normalization', () => {
    const again = normalizeMenu(rawMenuSnapshot);

    expect(again.map((item) => item.id)).toEqual(menuItems.map((item) => item.id));
  });

  it('adds a deterministic suffix when two items resolve to the same slug', () => {
    const normalized = normalizeMenu([
      rawItem({ name: 'Тест' }),
      rawItem({ name: 'Тест' }),
      rawItem({ name: 'Тест' }),
    ]);

    expect(normalized.map((item) => item.id)).toEqual(['sushi-test', 'sushi-test-2', 'sushi-test-3']);
  });

  it('has an integer positive price for every item', () => {
    for (const item of menuItems) {
      expect(Number.isInteger(item.price)).toBe(true);
      expect(item.price).toBeGreaterThan(0);
    }
  });

  it('does not invent weights or counts missing from the snapshot', () => {
    menuItems.forEach((item, index) => {
      const raw = rawMenuSnapshot[index]!;
      expect(item.weight).toBe(rawInteger(raw.weight));
      expect(item.count).toBe(rawInteger(raw.count));
    });

    expect(menuItems.filter((item) => item.weight === null).map((item) => item.name)).toEqual([
      'Конвертик с Лососем',
      'Конвертик с Курицей',
      'Конвертик с Крабом',
      'Креветки в темпуре',
    ]);
    expect(menuItems.filter((item) => item.count !== null && item.category !== 'sets')).toHaveLength(1);
  });

  it('preserves the snapshot order inside every category', () => {
    expect(menuItems.map((item) => item.name)).toEqual(rawMenuSnapshot.map((item) => item.name));

    for (const category of MENU_CATEGORIES) {
      const fromSnapshot = rawMenuSnapshot
        .filter((raw) => raw.cat === category.source)
        .map((raw) => raw.name);
      expect(menuItems.filter((item) => item.category === category.id).map((item) => item.name)).toEqual(
        fromSnapshot,
      );
    }
  });

  it('keeps the four items without weight and the empty set description', () => {
    expect(menuItems.find((item) => item.name === 'Конвертик с Лососем')).toMatchObject({
      category: 'rolls',
      subcategory: 'zharenye',
      price: 450,
      weight: null,
      count: null,
    });
    expect(menuItems.find((item) => item.name === 'Креветки в темпуре')).toMatchObject({
      weight: null,
      count: 6,
    });
    expect(menuItems.find((item) => item.name === 'Сет №1')).toMatchObject({
      category: 'sets',
      subcategory: null,
      price: 530,
      weight: 300,
      count: 18,
    });
    expect(menuItems.find((item) => item.name === 'Сет MIX')?.description).toBeNull();
  });

  it('attaches photos to the documented items and keeps the rest on placeholders', () => {
    expect(menuItems.filter((item) => item.photo !== null)).toHaveLength(13);
    expect(menuItems.filter((item) => item.photo === null)).toHaveLength(130);
  });
});

describe('menu route resolution', () => {
  it('resolves categories and subcategories to their items', () => {
    expect(resolveMenuRoute('sushi', undefined)?.items).toHaveLength(7);
    expect(resolveMenuRoute('rolls', undefined)?.items).toHaveLength(97);
    expect(resolveMenuRoute('rolls', 'slozhnye')?.items).toHaveLength(51);
    expect(resolveMenuRoute('sets', undefined)?.items).toHaveLength(39);
  });

  it('returns null for unknown categories and subcategories', () => {
    expect(resolveMenuRoute('unknown', undefined)).toBeNull();
    expect(resolveMenuRoute('rolls', 'unknown')).toBeNull();
  });

  it('returns null for a subcategory on sushi or sets', () => {
    expect(resolveMenuRoute('sushi', 'klassicheskie')).toBeNull();
    expect(resolveMenuRoute('sets', 'zharenye')).toBeNull();
  });
});
