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
    <header className="border-b border-ink/10 bg-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-ink">
          <BrandMark className="h-8 w-8 text-vermilion" />
          <span className="font-display text-2xl font-semibold tracking-wide">{config.brand.name}</span>
        </Link>

        <nav aria-label="Основная навигация" className="order-3 w-full sm:order-none sm:w-auto">
          <ul className="flex flex-wrap items-center gap-x-5 text-sm">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="inline-flex min-h-11 min-w-11 items-center text-ink/80 hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2" data-slot="header-actions">
          {primaryPhone ? (
            <a
              href={`tel:${primaryPhone.tel}`}
              className="inline-flex min-h-11 items-center rounded-full bg-vermilion px-4 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
            >
              Позвонить
            </a>
          ) : null}
          {showCart ? (
            <>
              <Link
                to="/cart"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/20 bg-paper-raised px-3 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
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
                  className="inline-flex min-w-6 items-center justify-center rounded-full bg-vermilion px-1.5 text-xs font-semibold tabular-nums text-on-vermilion"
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
