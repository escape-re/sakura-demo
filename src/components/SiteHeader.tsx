import { Link } from 'react-router-dom';

import { buildNavItems } from '../app/navigation';
import type { SiteConfig } from '../config/site';
import { BrandMark } from './BrandMark';

interface SiteHeaderProps {
  readonly config: SiteConfig;
}

export function SiteHeader({ config }: SiteHeaderProps) {
  const navItems = buildNavItems(config);
  const primaryPhone = config.brand.phones.at(0);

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
                  className="inline-flex min-h-11 items-center text-ink/80 transition-colors hover:text-vermilion"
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
              href={primaryPhone.tel}
              className="inline-flex min-h-11 items-center rounded-full bg-vermilion px-4 text-sm font-medium text-paper transition-colors hover:bg-ink"
            >
              Позвонить
            </a>
          ) : null}
          {/* The cart entry point goes into this slot in ticket #4. */}
        </div>
      </div>
    </header>
  );
}
