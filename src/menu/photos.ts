/**
 * Local photo seam.
 *
 * Every processed original is imported as a Vite asset, so the build hashes the
 * file and prefixes the GitHub Pages base. All photos are 4:3 WebP in 600 and
 * 1200 px widths; components only read the typed `Photo` shape through the
 * helpers below.
 *
 * Only the hero and the three category banners keep pictures. Every menu item
 * renders the branded placeholder, so there is deliberately no item-photo
 * resolver: a dish photo must not reappear without its attribution.
 */

import type { MenuCategoryId, Photo, PhotoSlug } from './types';

import heroSmall from '../assets/photos/hero-sushi-platter-600.webp';
import heroLarge from '../assets/photos/hero-sushi-platter-1200.webp';
import catSushiSmall from '../assets/photos/cat-sushi-nigiri-600.webp';
import catSushiLarge from '../assets/photos/cat-sushi-nigiri-1200.webp';
import catRollsSmall from '../assets/photos/cat-rolls-maki-600.webp';
import catRollsLarge from '../assets/photos/cat-rolls-maki-1200.webp';
import catSetsSmall from '../assets/photos/cat-sets-bento-600.webp';
import catSetsLarge from '../assets/photos/cat-sets-bento-1200.webp';

const PHOTO_WIDTH = 1200;
const PHOTO_HEIGHT = 900;

function photo(slug: PhotoSlug, small: string, large: string, alt: string): Photo {
  return {
    slug,
    src: large,
    srcSet: `${small} 600w, ${large} 1200w`,
    width: PHOTO_WIDTH,
    height: PHOTO_HEIGHT,
    alt,
  };
}

/**
 * The four processed originals that remain after the menu moved to the home
 * page. The record is keyed by the documented slug, so a missing asset or an
 * untyped slug is a compile error.
 */
export const PHOTO_ASSETS = {
  'hero-sushi-platter': photo(
    'hero-sushi-platter',
    heroSmall,
    heroLarge,
    'Ассорти нигири и маки на доске с соевым соусом и палочками',
  ),
  'cat-sushi-nigiri': photo(
    'cat-sushi-nigiri',
    catSushiSmall,
    catSushiLarge,
    'Нигири с лососем на тёмном сланце',
  ),
  'cat-rolls-maki': photo(
    'cat-rolls-maki',
    catRollsSmall,
    catRollsLarge,
    'Маки с тунцом, икрой и креветкой на белой тарелке',
  ),
  'cat-sets-bento': photo(
    'cat-sets-bento',
    catSetsSmall,
    catSetsLarge,
    'Бенто-бокс с набором суши и палочками',
  ),
} satisfies Record<PhotoSlug, Photo>;

/** Every processed slug, in catalogue order. */
export const PHOTO_SLUGS = Object.keys(PHOTO_ASSETS) as readonly PhotoSlug[];

/** Hero photo: eager and high priority, never lazy. */
export const HERO_PHOTO: Photo = PHOTO_ASSETS['hero-sushi-platter'];

/** One banner photo per menu category section. */
export const CATEGORY_PHOTOS: Readonly<Record<MenuCategoryId, Photo>> = {
  sushi: PHOTO_ASSETS['cat-sushi-nigiri'],
  rolls: PHOTO_ASSETS['cat-rolls-maki'],
  sets: PHOTO_ASSETS['cat-sets-bento'],
};
