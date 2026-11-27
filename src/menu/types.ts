/** Public types for the normalized menu. */

export type MenuCategoryId = 'sushi' | 'rolls' | 'sets';

export type MenuSubcategoryId = 'klassicheskie' | 'slozhnye' | 'zharenye' | 'zapechenye';

/** One snapshot row as stored in `raw/final_menu.json`; never edited in place. */
export interface RawMenuItem {
  readonly cat: string;
  readonly seg: string;
  readonly name: string;
  readonly price: string;
  readonly weight: string;
  readonly count: string;
  readonly text: string;
}

/** The 26 processed originals documented in `.agent-notes/photos/catalog.md`. */
export type PhotoSlug =
  | 'hero-sushi-platter'
  | 'cat-sushi-nigiri'
  | 'cat-rolls-maki'
  | 'cat-sets-bento'
  | 'sub-classic-hosomaki'
  | 'sub-complex-dragon'
  | 'sub-fried-tempura'
  | 'sub-baked-cheese'
  | 'item-philadelphia'
  | 'item-california'
  | 'item-dynamite'
  | 'item-vulkan'
  | 'item-ginza'
  | 'item-ebi-maki'
  | 'item-boston'
  | 'item-roll-salmon'
  | 'item-sushi-salmon'
  | 'item-sushi-shrimp'
  | 'item-sushi-ikura'
  | 'item-sushi-crab'
  | 'item-chuka-salad'
  | 'alt-hero-dark'
  | 'alt-philly-roll'
  | 'alt-california-square'
  | 'alt-rolls-overhead'
  | 'alt-salmon-roll-clean';

/**
 * One local WebP photo with both width candidates.
 *
 * `src` is the 1200 px asset; `srcSet` offers 600 and 1200 px. Dimensions are
 * always 4:3 and let the browser reserve space before the image loads.
 */
export interface Photo {
  readonly slug: PhotoSlug;
  readonly src: string;
  readonly srcSet: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
}

/** A photo attached to a menu item; kept as an alias for the menu seam. */
export type MenuItemPhoto = Photo;

/** Typed menu item the UI renders; normalized once from the raw snapshot. */
export interface MenuItem {
  readonly id: string;
  readonly category: MenuCategoryId;
  readonly subcategory: MenuSubcategoryId | null;
  readonly name: string;
  readonly price: number;
  readonly weight: number | null;
  readonly count: number | null;
  readonly description: string | null;
  readonly photo: MenuItemPhoto | null;
}

export interface MenuSubcategory {
  readonly id: MenuSubcategoryId;
  readonly label: string;
  readonly source: string;
}

export interface MenuCategory {
  readonly id: MenuCategoryId;
  readonly label: string;
  readonly source: string;
  readonly subcategories: readonly MenuSubcategory[];
}

export interface ResolvedMenuRoute {
  readonly category: MenuCategory;
  readonly subcategory: MenuSubcategory | null;
  readonly items: readonly MenuItem[];
}
