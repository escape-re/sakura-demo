import { Link } from 'react-router-dom';

import { ORDER_ADDITIONS } from '../additions';
import { buildNavItems } from '../app/navigation';
import { useCart } from '../cart/CartProvider';
import type { SiteConfig } from '../config/site';
import { formatPositionCount } from '../lib/format';
import { BrandMark } from './BrandMark';

interface SiteHeaderProps {
  readonly config: SiteConfig;
}

export function SiteHeader({ config }: SiteHeaderProps) {
  const navItems = buildNavItems(config);
  const primaryPhone = config.brand.phones.at(0);
  const showCart = config.features.orderMode === 'cart';
  const { cart, menuItemCount } = useCart();
  // Additions do not change the header counter, so the polite status region
  // names them separately; otherwise adding a sauce would be silent.
  const additions = cart.additionLines.flatMap((line) => {
    const addition = ORDER_ADDITIONS.find((candidate) => candidate.id === line.id);

    return addition === undefined ? [] : [`${addition.name} × ${line.quantity}`];
  });
  const announcement = [
    menuItemCount === 0 ? null : `В корзине ${formatPositionCount(menuItemCount)}`,
    additions.length === 0 ? null : `Дополнения: ${additions.join(', ')}`,
  ]
    .filter((part): part is string => part !== null)
    .join('. ');
  const cartStatus = announcement === '' ? 'Корзина пуста' : announcement;

  return (
    <header>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 md:flex-nowrap md:items-baseline md:gap-x-6 md:py-3">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-ink md:items-baseline">
          <BrandMark className="hidden h-8 w-8 shrink-0 self-center text-vermilion sm:block" />
          <span className="font-display text-2xl font-semibold tracking-wide">{config.brand.name}</span>
        </Link>

        <nav
          aria-label="Основная навигация"
          className="order-3 flex w-full items-baseline md:order-none md:w-auto"
        >
          <ul className="flex flex-wrap items-baseline gap-x-5 text-sm">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="inline-block py-3 text-ink/80 hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div
          className="ml-auto flex items-center gap-1.5 md:self-center md:gap-2"
          data-slot="header-actions"
        >
          {primaryPhone ? (
            <a
              href={`tel:${primaryPhone.tel}`}
              className="inline-flex min-h-11 items-center rounded-full bg-vermilion px-3 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink md:px-4"
            >
              Позвонить
            </a>
          ) : null}
          {showCart ? (
            <>
              <Link
                to="/cart"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/20 bg-paper-raised px-2.5 text-sm font-medium text-ink transition-colors hover:border-ink md:gap-2 md:px-3"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 md:h-5 md:w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h6.4a2 2 0 0 0 2-1.6L20 8H7" />
                  <circle cx="10" cy="20" r="1" />
                  <circle cx="17" cy="20" r="1" />
                </svg>
                <span>Корзина</span>
                <span
                  aria-hidden="true"
                  className="inline-flex min-w-5 items-center justify-center rounded-full bg-vermilion px-1 text-xs font-semibold tabular-nums text-on-vermilion md:min-w-6 md:px-1.5"
                >
                  {menuItemCount}
                </span>
              </Link>
              <span
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="sr-only"
              >
                {cartStatus}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
