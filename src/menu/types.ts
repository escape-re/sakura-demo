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

export interface MenuItemPhoto {
  readonly src: string;
  readonly alt: string;
}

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
