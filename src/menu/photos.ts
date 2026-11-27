/**
 * Local photo seam.
 *
 * Every processed original is imported as a Vite asset, so the build hashes the
 * file and prefixes the GitHub Pages base. All photos are 4:3 WebP in 600 and
 * 1200 px widths; components only read the typed `Photo` shape through the
 * helpers below. Menu items without an entry keep the branded placeholder.
 */

import type {
  MenuCategoryId,
  MenuItem,
  MenuItemPhoto,
  MenuSubcategoryId,
  Photo,
  PhotoSlug,
} from './types';

import heroSmall from '../assets/photos/hero-sushi-platter-600.webp';
import heroLarge from '../assets/photos/hero-sushi-platter-1200.webp';
import catSushiSmall from '../assets/photos/cat-sushi-nigiri-600.webp';
import catSushiLarge from '../assets/photos/cat-sushi-nigiri-1200.webp';
import catRollsSmall from '../assets/photos/cat-rolls-maki-600.webp';
import catRollsLarge from '../assets/photos/cat-rolls-maki-1200.webp';
import catSetsSmall from '../assets/photos/cat-sets-bento-600.webp';
import catSetsLarge from '../assets/photos/cat-sets-bento-1200.webp';
import subClassicSmall from '../assets/photos/sub-classic-hosomaki-600.webp';
import subClassicLarge from '../assets/photos/sub-classic-hosomaki-1200.webp';
import subComplexSmall from '../assets/photos/sub-complex-dragon-600.webp';
import subComplexLarge from '../assets/photos/sub-complex-dragon-1200.webp';
import subFriedSmall from '../assets/photos/sub-fried-tempura-600.webp';
import subFriedLarge from '../assets/photos/sub-fried-tempura-1200.webp';
import subBakedSmall from '../assets/photos/sub-baked-cheese-600.webp';
import subBakedLarge from '../assets/photos/sub-baked-cheese-1200.webp';
import philadelphiaSmall from '../assets/photos/item-philadelphia-600.webp';
import philadelphiaLarge from '../assets/photos/item-philadelphia-1200.webp';
import californiaSmall from '../assets/photos/item-california-600.webp';
import californiaLarge from '../assets/photos/item-california-1200.webp';
import dynamiteSmall from '../assets/photos/item-dynamite-600.webp';
import dynamiteLarge from '../assets/photos/item-dynamite-1200.webp';
import vulkanSmall from '../assets/photos/item-vulkan-600.webp';
import vulkanLarge from '../assets/photos/item-vulkan-1200.webp';
import ginzaSmall from '../assets/photos/item-ginza-600.webp';
import ginzaLarge from '../assets/photos/item-ginza-1200.webp';
import ebiMakiSmall from '../assets/photos/item-ebi-maki-600.webp';
import ebiMakiLarge from '../assets/photos/item-ebi-maki-1200.webp';
import bostonSmall from '../assets/photos/item-boston-600.webp';
import bostonLarge from '../assets/photos/item-boston-1200.webp';
import rollSalmonSmall from '../assets/photos/item-roll-salmon-600.webp';
import rollSalmonLarge from '../assets/photos/item-roll-salmon-1200.webp';
import sushiSalmonSmall from '../assets/photos/item-sushi-salmon-600.webp';
import sushiSalmonLarge from '../assets/photos/item-sushi-salmon-1200.webp';
import sushiShrimpSmall from '../assets/photos/item-sushi-shrimp-600.webp';
import sushiShrimpLarge from '../assets/photos/item-sushi-shrimp-1200.webp';
import sushiIkuraSmall from '../assets/photos/item-sushi-ikura-600.webp';
import sushiIkuraLarge from '../assets/photos/item-sushi-ikura-1200.webp';
import sushiCrabSmall from '../assets/photos/item-sushi-crab-600.webp';
import sushiCrabLarge from '../assets/photos/item-sushi-crab-1200.webp';
import chukaSaladSmall from '../assets/photos/item-chuka-salad-600.webp';
import chukaSaladLarge from '../assets/photos/item-chuka-salad-1200.webp';
import altHeroSmall from '../assets/photos/alt-hero-dark-600.webp';
import altHeroLarge from '../assets/photos/alt-hero-dark-1200.webp';
import altPhillySmall from '../assets/photos/alt-philly-roll-600.webp';
import altPhillyLarge from '../assets/photos/alt-philly-roll-1200.webp';
import altCaliforniaSmall from '../assets/photos/alt-california-square-600.webp';
import altCaliforniaLarge from '../assets/photos/alt-california-square-1200.webp';
import altRollsSmall from '../assets/photos/alt-rolls-overhead-600.webp';
import altRollsLarge from '../assets/photos/alt-rolls-overhead-1200.webp';
import altSalmonSmall from '../assets/photos/alt-salmon-roll-clean-600.webp';
import altSalmonLarge from '../assets/photos/alt-salmon-roll-clean-1200.webp';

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
 * All 26 processed originals. The record is keyed by the documented slug, so a
 * missing asset or an untyped slug is a compile error.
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
  'sub-classic-hosomaki': photo(
    'sub-classic-hosomaki',
    subClassicSmall,
    subClassicLarge,
    'Тонкие хосомаки с разной начинкой на белом фоне',
  ),
  'sub-complex-dragon': photo(
    'sub-complex-dragon',
    subComplexSmall,
    subComplexLarge,
    'Ролл с авокадо, масаго и лимоном на тёмном столе',
  ),
  'sub-fried-tempura': photo(
    'sub-fried-tempura',
    subFriedSmall,
    subFriedLarge,
    'Жареные роллы в темпуре и суши в коробке',
  ),
  'sub-baked-cheese': photo(
    'sub-baked-cheese',
    subBakedSmall,
    subBakedLarge,
    'Запечённые роллы под соусом и сырной шапкой',
  ),
  'item-philadelphia': photo(
    'item-philadelphia',
    philadelphiaSmall,
    philadelphiaLarge,
    'Урамаки с лососем и сливочным сыром под соусом',
  ),
  'item-california': photo(
    'item-california',
    californiaSmall,
    californiaLarge,
    'Ролл с оранжевым и зелёным тобико',
  ),
  'item-dynamite': photo(
    'item-dynamite',
    dynamiteSmall,
    dynamiteLarge,
    'Запечённый ролл под кремовым соусом с зелёным луком',
  ),
  'item-vulkan': photo(
    'item-vulkan',
    vulkanSmall,
    vulkanLarge,
    'Запечённый ролл с крабовой шапкой и соусом',
  ),
  'item-ginza': photo(
    'item-ginza',
    ginzaSmall,
    ginzaLarge,
    'Обжаренные мини-роллы с сырной начинкой и соусом',
  ),
  'item-ebi-maki': photo(
    'item-ebi-maki',
    ebiMakiSmall,
    ebiMakiLarge,
    'Ролл в темпуре с креветкой на чёрной тарелке',
  ),
  'item-boston': photo(
    'item-boston',
    bostonSmall,
    bostonLarge,
    'Унаги-ролл с сыром и огурцом под соусом',
  ),
  'item-roll-salmon': photo(
    'item-roll-salmon',
    rollSalmonSmall,
    rollSalmonLarge,
    'Маки с лососем на бамбуковой циновке',
  ),
  'item-sushi-salmon': photo(
    'item-sushi-salmon',
    sushiSalmonSmall,
    sushiSalmonLarge,
    'Нигири с лососем на рисе',
  ),
  'item-sushi-shrimp': photo(
    'item-sushi-shrimp',
    sushiShrimpSmall,
    sushiShrimpLarge,
    'Нигири с креветкой на светлом сланце',
  ),
  'item-sushi-ikura': photo(
    'item-sushi-ikura',
    sushiIkuraSmall,
    sushiIkuraLarge,
    'Гункан с икрой лосося',
  ),
  'item-sushi-crab': photo(
    'item-sushi-crab',
    sushiCrabSmall,
    sushiCrabLarge,
    'Гункан с мясом краба',
  ),
  'item-chuka-salad': photo(
    'item-chuka-salad',
    chukaSaladSmall,
    chukaSaladLarge,
    'Салат чука с кунжутом в белой пиале',
  ),
  'alt-hero-dark': photo(
    'alt-hero-dark',
    altHeroSmall,
    altHeroLarge,
    'Ролл под соусом на чёрной тарелке',
  ),
  'alt-philly-roll': photo(
    'alt-philly-roll',
    altPhillySmall,
    altPhillyLarge,
    'Кусок ролла с лососем и сливочным сыром',
  ),
  'alt-california-square': photo(
    'alt-california-square',
    altCaliforniaSmall,
    altCaliforniaLarge,
    'Калифорния-ролл на квадратной тарелке с соевым соусом',
  ),
  'alt-rolls-overhead': photo(
    'alt-rolls-overhead',
    altRollsSmall,
    altRollsLarge,
    'Роллы на деревянной доске, вид сверху',
  ),
  'alt-salmon-roll-clean': photo(
    'alt-salmon-roll-clean',
    altSalmonSmall,
    altSalmonLarge,
    'Ролл с лососем и авокадо на белом фоне',
  ),
} satisfies Record<PhotoSlug, Photo>;

/** Every processed slug, in catalogue order. */
export const PHOTO_SLUGS = Object.keys(PHOTO_ASSETS) as readonly PhotoSlug[];

/** The 13 menu items that get a photo, by stable item id. */
const MENU_ITEM_PHOTO_SLUGS: Readonly<Partial<Record<string, PhotoSlug>>> = {
  'sushi-chuka-salat': 'item-chuka-salad',
  'sushi-krab': 'item-sushi-crab',
  'sushi-krevetka': 'item-sushi-shrimp',
  'sushi-losos': 'item-sushi-salmon',
  'sushi-ikura': 'item-sushi-ikura',
  'rolls-klassicheskie-losos': 'item-roll-salmon',
  'rolls-slozhnye-filadelfiya': 'item-philadelphia',
  'rolls-slozhnye-boston': 'item-boston',
  'rolls-slozhnye-kaliforniya': 'item-california',
  'rolls-zharenye-ebi-maki': 'item-ebi-maki',
  'rolls-zharenye-ginza': 'item-ginza',
  'rolls-zapechenye-vulkan': 'item-vulkan',
  'rolls-zapechenye-dinamit': 'item-dynamite',
};

/** Resolves the photo for a menu item, or `null` for the branded placeholder. */
export function resolveMenuItemPhoto(item: Pick<MenuItem, 'id'>): MenuItemPhoto | null {
  const slug = MENU_ITEM_PHOTO_SLUGS[item.id];

  return slug === undefined ? null : PHOTO_ASSETS[slug];
}

/** Hero photo: eager and high priority, never lazy. */
export const HERO_PHOTO: Photo = PHOTO_ASSETS['hero-sushi-platter'];

/** One photo per menu category tile. */
export const CATEGORY_PHOTOS: Readonly<Record<MenuCategoryId, Photo>> = {
  sushi: PHOTO_ASSETS['cat-sushi-nigiri'],
  rolls: PHOTO_ASSETS['cat-rolls-maki'],
  sets: PHOTO_ASSETS['cat-sets-bento'],
};

/** One photo per rolls subcategory tile. */
export const SUBCATEGORY_PHOTOS: Readonly<Record<MenuSubcategoryId, Photo>> = {
  klassicheskie: PHOTO_ASSETS['sub-classic-hosomaki'],
  slozhnye: PHOTO_ASSETS['sub-complex-dragon'],
  zharenye: PHOTO_ASSETS['sub-fried-tempura'],
  zapechenye: PHOTO_ASSETS['sub-baked-cheese'],
};
