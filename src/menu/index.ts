/** Public menu module: normalized data, routes, description cleaning and photos. */

export {
  MENU_CATEGORIES,
  MENU_TOTAL_COUNT,
  menuItems,
  menuItemsByCategory,
  normalizeMenu,
  rawMenuSnapshot,
  resolveMenuRoute,
} from './catalog';
export { cleanDescription } from './description';
export {
  CATEGORY_PHOTOS,
  HERO_PHOTO,
  PHOTO_ASSETS,
  PHOTO_SLUGS,
  SUBCATEGORY_PHOTOS,
  resolveMenuItemPhoto,
} from './photos';
export type {
  MenuCategory,
  MenuCategoryId,
  MenuItem,
  MenuItemPhoto,
  MenuSubcategory,
  MenuSubcategoryId,
  Photo,
  PhotoSlug,
  RawMenuItem,
  ResolvedMenuRoute,
} from './types';
