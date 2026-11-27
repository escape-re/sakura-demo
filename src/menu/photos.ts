/**
 * Image seam for menu items.
 *
 * Ticket #9 attaches real photos by adding entries to `MENU_ITEM_PHOTOS`; the
 * card and dialog only read `MenuItem.photo` and keep rendering the branded
 * placeholder while the resolver returns `null`.
 */

import type { MenuItem, MenuItemPhoto } from './types';

const MENU_ITEM_PHOTOS: Readonly<Record<string, MenuItemPhoto>> = {};

/** Resolves the photo for an item, or `null` while no asset is attached. */
export function resolveMenuItemPhoto(item: Pick<MenuItem, 'id'>): MenuItemPhoto | null {
  return MENU_ITEM_PHOTOS[item.id] ?? null;
}
