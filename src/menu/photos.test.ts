import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  CATEGORY_PHOTOS,
  HERO_PHOTO,
  PHOTO_ASSETS,
  PHOTO_SLUGS,
  SUBCATEGORY_PHOTOS,
  menuItems,
  resolveMenuItemPhoto,
  type Photo,
} from './index';

/** Independent catalogue of the 26 processed originals from `.agent-notes/photos`. */
const EXPECTED_SLUGS = [
  'hero-sushi-platter',
  'cat-sushi-nigiri',
  'cat-rolls-maki',
  'cat-sets-bento',
  'sub-classic-hosomaki',
  'sub-complex-dragon',
  'sub-fried-tempura',
  'sub-baked-cheese',
  'item-philadelphia',
  'item-california',
  'item-dynamite',
  'item-vulkan',
  'item-ginza',
  'item-ebi-maki',
  'item-boston',
  'item-roll-salmon',
  'item-sushi-salmon',
  'item-sushi-shrimp',
  'item-sushi-ikura',
  'item-sushi-crab',
  'item-chuka-salad',
  'alt-hero-dark',
  'alt-philly-roll',
  'alt-california-square',
  'alt-rolls-overhead',
  'alt-salmon-roll-clean',
] as const;

const PHOTOS_DIR = resolve(process.cwd(), 'src/assets/photos');

const ITEM_PHOTOS = [
  ['sushi-chuka-salat', 'item-chuka-salad'],
  ['sushi-krab', 'item-sushi-crab'],
  ['sushi-krevetka', 'item-sushi-shrimp'],
  ['sushi-losos', 'item-sushi-salmon'],
  ['sushi-ikura', 'item-sushi-ikura'],
  ['rolls-klassicheskie-losos', 'item-roll-salmon'],
  ['rolls-slozhnye-filadelfiya', 'item-philadelphia'],
  ['rolls-slozhnye-boston', 'item-boston'],
  ['rolls-slozhnye-kaliforniya', 'item-california'],
  ['rolls-zharenye-ebi-maki', 'item-ebi-maki'],
  ['rolls-zharenye-ginza', 'item-ginza'],
  ['rolls-zapechenye-vulkan', 'item-vulkan'],
  ['rolls-zapechenye-dinamit', 'item-dynamite'],
] as const;

function allPhotos(): readonly Photo[] {
  return Object.values(PHOTO_ASSETS);
}

describe('photo manifest', () => {
  it('covers exactly the 26 documented slugs', () => {
    expect([...PHOTO_SLUGS].sort()).toEqual([...EXPECTED_SLUGS].sort());
    expect(Object.keys(PHOTO_ASSETS)).toHaveLength(EXPECTED_SLUGS.length);
  });

  it('uses local URLs only, with 600 and 1200 candidates and explicit 4:3 dimensions', () => {
    for (const photo of allPhotos()) {
      expect(photo.src).not.toMatch(/^https?:/u);
      expect(photo.srcSet).not.toMatch(/https?:/u);
      expect(photo.srcSet).toMatch(/\s600w(?:,|$)/u);
      expect(photo.srcSet).toMatch(/\s1200w(?:,|$)/u);
      expect(photo.width).toBe(1200);
      expect(photo.height).toBe(900);
    }
  });

  it('describes every scene without calling it a photo', () => {
    for (const photo of allPhotos()) {
      expect(photo.alt.trim().length).toBeGreaterThan(0);
      expect(photo.alt).not.toMatch(/фото|изображени/u);
    }
  });

  it.each(EXPECTED_SLUGS)('ships non-empty 600 and 1200 WebP files for %s', async (slug) => {
    for (const width of [600, 1200] as const) {
      const file = join(PHOTOS_DIR, `${slug}-${width}.webp`);
      const buffer = await readFile(file);

      expect(buffer.length).toBeGreaterThan(0);
      expect(buffer.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(buffer.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }
  });

  it('maps hero and tile photos to their recommended slugs', () => {
    expect(HERO_PHOTO.slug).toBe('hero-sushi-platter');

    expect(CATEGORY_PHOTOS).toMatchObject({
      sushi: { slug: 'cat-sushi-nigiri' },
      rolls: { slug: 'cat-rolls-maki' },
      sets: { slug: 'cat-sets-bento' },
    });

    expect(SUBCATEGORY_PHOTOS).toMatchObject({
      klassicheskie: { slug: 'sub-classic-hosomaki' },
      slozhnye: { slug: 'sub-complex-dragon' },
      zharenye: { slug: 'sub-fried-tempura' },
      zapechenye: { slug: 'sub-baked-cheese' },
    });
  });
});

describe('menu item photo resolution', () => {
  it('gives exactly 13 items a photo and leaves the other 130 on the placeholder', () => {
    expect(menuItems.filter((item) => item.photo !== null)).toHaveLength(13);
    expect(menuItems.filter((item) => item.photo === null)).toHaveLength(130);
  });

  it('attaches the recommended slug to each photographed item id', () => {
    for (const [itemId, slug] of ITEM_PHOTOS) {
      const item = menuItems.find((candidate) => candidate.id === itemId);

      expect(item, `missing menu item ${itemId}`).toBeDefined();
      expect(item?.photo?.slug).toBe(slug);
    }
  });

  it('returns null for an item without a photo', () => {
    const placeholderItem = menuItems.find((item) => item.id === 'sushi-spaysi');

    expect(placeholderItem).toBeDefined();
    expect(resolveMenuItemPhoto({ id: 'sushi-spaysi' })).toBeNull();
    expect(resolveMenuItemPhoto({ id: 'not-a-menu-item' })).toBeNull();
  });

  it('gives every resolved photo the full typed shape', () => {
    const photo = resolveMenuItemPhoto({ id: 'rolls-slozhnye-filadelfiya' });

    expect(photo).not.toBeNull();
    expect(photo).toMatchObject({
      slug: 'item-philadelphia',
      width: 1200,
      height: 900,
    });
    expect(photo?.src).toEqual(expect.any(String));
    expect(photo?.srcSet).toEqual(expect.any(String));
    expect(photo?.alt).toEqual(expect.any(String));
  });
});
