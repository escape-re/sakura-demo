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
export { resolveMenuItemPhoto } from './photos';
export type {
  MenuCategory,
  MenuCategoryId,
  MenuItem,
  MenuItemPhoto,
  MenuSubcategory,
  MenuSubcategoryId,
  RawMenuItem,
  ResolvedMenuRoute,
} from './types';
