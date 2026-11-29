import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { CATEGORY_PHOTOS, HERO_PHOTO, PHOTO_ASSETS, PHOTO_SLUGS, menuItems, type Photo } from './index';

/** Independent catalogue of the four processed originals documented in `docs/photo-credits.md`. */
const EXPECTED_SLUGS = [
  'hero-sushi-platter',
  'cat-sushi-nigiri',
  'cat-rolls-maki',
  'cat-sets-bento',
] as const;

const PHOTOS_DIR = resolve(process.cwd(), 'src/assets/photos');

function allPhotos(): readonly Photo[] {
  return Object.values(PHOTO_ASSETS);
}

describe('photo manifest', () => {
  it('covers exactly the four documented slugs', () => {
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

  it('maps hero and category banner photos to their recommended slugs', () => {
    expect(HERO_PHOTO.slug).toBe('hero-sushi-platter');

    expect(CATEGORY_PHOTOS).toMatchObject({
      sushi: { slug: 'cat-sushi-nigiri' },
      rolls: { slug: 'cat-rolls-maki' },
      sets: { slug: 'cat-sets-bento' },
    });
  });
});

describe('menu item photos', () => {
  it('leaves every one of the 143 items on the branded placeholder', () => {
    expect(menuItems).toHaveLength(143);
    expect(menuItems.filter((item) => item.photo !== null)).toHaveLength(0);
  });
});
