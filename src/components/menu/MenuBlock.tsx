import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useCart } from '../../cart/CartProvider';
import type { SiteConfig } from '../../config/site';
import { formatPositionCount } from '../../lib/format';
import {
  CATEGORY_PHOTOS,
  MENU_CATEGORIES,
  MENU_TOTAL_COUNT,
  menuItems,
  menuItemsByCategory,
  type MenuCategory,
  type MenuItem,
} from '../../menu';
import { PhotoImage } from '../PhotoImage';
import { MenuCard } from './MenuCard';
import { MenuItemDialog } from './MenuItemDialog';

interface MenuBlockProps {
  readonly config: SiteConfig;
}

/**
 * The whole menu on the home page: intro, sticky category chips, three sections
 * with a category banner each, textual rolls subheadings and every item card.
 *
 * Anchors `#menu`, `#menu-<category>` and `#menu-rolls-<subcategory>` are the
 * contract used by `/menu/...` redirects and the header nav, so they stay on
 * the structural elements rather than on decorative wrappers.
 */
export function MenuBlock({ config }: MenuBlockProps) {
  const { addMenuItem, setMenuQuantity, cart } = useCart();
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const openItem = menuItems.find((item) => item.id === openItemId) ?? null;

  const handleOpen = useCallback((item: MenuItem) => setOpenItemId(item.id), []);
  const handleClose = useCallback(() => setOpenItemId(null), []);

  const canAddToCart = config.features.orderMode === 'cart';
  const primaryPhone = config.brand.phones.at(0);
  const quantities = useMemo(
    () => new Map(cart.menuLines.map((line) => [line.id, line.quantity] as const)),
    [cart],
  );
  const handleAdd = useCallback(
    (item: MenuItem, quantity = 1) => addMenuItem(item.id, quantity),
    [addMenuItem],
  );
  const handleRemoveOne = useCallback(
    (item: MenuItem, quantity: number) => setMenuQuantity(item.id, quantity - 1),
    [setMenuQuantity],
  );

  return (
    <section
      id="menu"
      aria-labelledby="menu-heading"
      className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16"
    >
      <h2
        id="menu-heading"
        className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
      >
        Меню
      </h2>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/70">
        {`Суши, роллы и сеты — ${formatPositionCount(MENU_TOTAL_COUNT)}.`}
      </p>

      <nav
        aria-label="Категории меню"
        style={{ top: 'var(--sticky-header-height)' }}
        className="sticky z-40 -mx-4 mt-5 border-y border-ink/10 bg-paper/95 px-4 py-2 backdrop-blur"
      >
        <ul className="flex flex-wrap gap-2">
          {MENU_CATEGORIES.map((category) => (
            <li key={category.id}>
              <Link
                to={`/#menu-${category.id}`}
                className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-paper-raised px-4 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                {category.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {MENU_CATEGORIES.map((category) => (
        <MenuCategorySection
          key={category.id}
          category={category}
          quantities={quantities}
          onOpen={handleOpen}
          onAdd={canAddToCart ? handleAdd : undefined}
          onRemoveOne={canAddToCart ? handleRemoveOne : undefined}
        />
      ))}

      {openItem !== null ? (
        <MenuItemDialog
          item={openItem}
          onClose={handleClose}
          onAdd={canAddToCart ? handleAdd : undefined}
          callPhone={canAddToCart ? undefined : primaryPhone}
        />
      ) : null}
    </section>
  );
}

interface MenuCategorySectionProps {
  readonly category: MenuCategory;
  readonly quantities: ReadonlyMap<string, number>;
  readonly onOpen: (item: MenuItem) => void;
  readonly onAdd?: (item: MenuItem) => void;
  readonly onRemoveOne?: (item: MenuItem, quantity: number) => void;
}

function MenuCategorySection({
  category,
  quantities,
  onOpen,
  onAdd,
  onRemoveOne,
}: MenuCategorySectionProps) {
  const items = menuItemsByCategory(category.id);
  const sectionId = `menu-${category.id}`;
  const headingId = `${sectionId}-heading`;

  return (
    <section
      id={sectionId}
      aria-labelledby={headingId}
      className="mt-10 rounded-3xl bg-[linear-gradient(180deg,var(--color-menu-tint)_0%,var(--color-paper)_70%)] p-3 sm:mt-12 sm:p-5"
    >
      <div className="relative isolate overflow-hidden rounded-2xl bg-hero">
        <PhotoImage
          photo={CATEGORY_PHOTOS[category.id]}
          sizes="(min-width: 1152px) 1152px, 100vw"
          alt=""
          className="h-36 w-full object-cover sm:h-52"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(19,17,16,0.92)_0%,rgba(19,17,16,0.55)_58%,rgba(19,17,16,0.12)_100%)]"
        />
        <h3
          id={headingId}
          className="absolute bottom-3 left-4 right-4 font-display text-2xl font-semibold leading-tight text-paper sm:bottom-4 sm:text-3xl"
        >
          {category.label}
        </h3>
      </div>

      <p className="mt-3 text-sm text-ink/70">{formatPositionCount(items.length)}</p>

      {category.subcategories.length === 0 ? (
        <MenuGrid
          items={items}
          quantities={quantities}
          onOpen={onOpen}
          onAdd={onAdd}
          onRemoveOne={onRemoveOne}
        />
      ) : (
        category.subcategories.map((subcategory) => {
          const subItems = items.filter((item) => item.subcategory === subcategory.id);

          return (
            <div key={subcategory.id} id={`${sectionId}-${subcategory.id}`} className="mt-8">
              <h4 className="font-display text-xl font-semibold leading-tight text-ink">
                {subcategory.label}
              </h4>
              <p className="mt-2 text-sm text-ink/70">{formatPositionCount(subItems.length)}</p>
              <MenuGrid
                items={subItems}
                quantities={quantities}
                onOpen={onOpen}
                onAdd={onAdd}
                onRemoveOne={onRemoveOne}
              />
            </div>
          );
        })
      )}
    </section>
  );
}

interface MenuGridProps {
  readonly items: readonly MenuItem[];
  readonly quantities: ReadonlyMap<string, number>;
  readonly onOpen: (item: MenuItem) => void;
  readonly onAdd?: (item: MenuItem) => void;
  readonly onRemoveOne?: (item: MenuItem, quantity: number) => void;
}

function MenuGrid({ items, quantities, onOpen, onAdd, onRemoveOne }: MenuGridProps) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <MenuCard
            item={item}
            quantity={quantities.get(item.id) ?? 0}
            onOpen={onOpen}
            onAdd={onAdd}
            onRemoveOne={onRemoveOne}
          />
        </li>
      ))}
    </ul>
  );
}
