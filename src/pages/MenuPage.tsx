import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { usePageTitle } from '../app/use-page-title';
import { useCart } from '../cart/CartProvider';
import { MenuCard } from '../components/menu/MenuCard';
import { MenuItemDialog } from '../components/menu/MenuItemDialog';
import { PhotoImage } from '../components/PhotoImage';
import type { SiteConfig } from '../config/site';
import { formatPositionCount } from '../lib/format';
import {
  MENU_CATEGORIES,
  SUBCATEGORY_PHOTOS,
  resolveMenuRoute,
  type MenuItem,
  type ResolvedMenuRoute,
} from '../menu';
import { NotFoundPage } from './NotFoundPage';

interface MenuPageProps {
  readonly config: SiteConfig;
}

/**
 * Menu routes: `/menu/:category` and `/menu/:category/:subcategory`.
 *
 * Invalid categories, unknown subcategories and subcategories on sushi/sets all
 * render the shared 404 page. Resolution happens before the stateful view so
 * hooks are never called conditionally.
 */
export function MenuPage({ config }: MenuPageProps) {
  const { category, subcategory } = useParams<{ category?: string; subcategory?: string }>();
  const resolved = resolveMenuRoute(category, subcategory);

  if (resolved === null) {
    return <NotFoundPage config={config} />;
  }

  return (
    <MenuView
      key={`${resolved.category.id}:${resolved.subcategory?.id ?? ''}`}
      config={config}
      resolved={resolved}
    />
  );
}

interface MenuViewProps {
  readonly config: SiteConfig;
  readonly resolved: ResolvedMenuRoute;
}

function MenuView({ config, resolved }: MenuViewProps) {
  usePageTitle(config, 'Меню');

  const { addMenuItem } = useCart();
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const openItem = resolved.items.find((item) => item.id === openItemId) ?? null;

  const handleOpen = useCallback((item: MenuItem) => setOpenItemId(item.id), []);
  const handleClose = useCallback(() => setOpenItemId(null), []);

  const canAddToCart = config.features.orderMode === 'cart';
  const primaryPhone = config.brand.phones.at(0);
  const handleAdd = useCallback(
    (item: MenuItem, quantity = 1) => addMenuItem(item.id, quantity),
    [addMenuItem],
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-14">
      <h1
        tabIndex={-1}
        className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl"
      >
        Меню
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/70">
        Реальные цены и веса из меню «{config.brand.name}» по снимку от {config.menuSnapshotDate}.
      </p>

      <nav aria-label="Категории меню" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {MENU_CATEGORIES.map((category) => {
            const isCurrent = category.id === resolved.category.id;

            return (
              <li key={category.id}>
                <Link
                  to={`/menu/${category.id}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors ${
                    isCurrent
                      ? 'bg-ink text-paper'
                      : 'border border-ink/20 bg-paper-raised text-ink hover:border-ink'
                  }`}
                >
                  {category.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {resolved.category.id === 'rolls' ? (
        <nav aria-label="Подкатегории роллов" className="mt-3">
          <ul className="flex flex-wrap gap-2">
            {resolved.category.subcategories.map((subcategory) => {
              const isCurrent = subcategory.id === resolved.subcategory?.id;

              return (
                <li key={subcategory.id}>
                  <Link
                    to={`/menu/rolls/${subcategory.id}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm transition-colors ${
                      isCurrent
                        ? 'bg-vermilion text-on-vermilion'
                        : 'border border-ink/20 bg-paper-raised text-ink/80 hover:border-ink hover:text-ink'
                    }`}
                  >
                    {subcategory.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      {resolved.category.id === 'rolls' && resolved.subcategory === null ? (
        <nav aria-label="Плитки подкатегорий роллов" className="mt-6">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {resolved.category.subcategories.map((subcategory) => (
              <li key={subcategory.id} className="min-w-0">
                <Link
                  to={`/menu/rolls/${subcategory.id}`}
                  className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-ink/10 bg-paper-raised transition-colors hover:border-vermilion/50"
                >
                  <span className="block aspect-[4/3] w-full overflow-hidden bg-paper">
                    <PhotoImage
                      photo={SUBCATEGORY_PHOTOS[subcategory.id]}
                      sizes="(min-width: 640px) 25vw, 50vw"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </span>
                  <span className="p-3 text-sm font-medium leading-snug text-ink">
                    {subcategory.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <p className="mt-6 text-sm text-ink/70" aria-live="polite">
        {formatPositionCount(resolved.items.length)}
      </p>

      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {resolved.items.map((item) => (
          <li key={item.id} className="min-w-0">
            <MenuCard
              item={item}
              onOpen={handleOpen}
              onAdd={canAddToCart ? handleAdd : undefined}
            />
          </li>
        ))}
      </ul>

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
