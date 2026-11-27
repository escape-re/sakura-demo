import { Link } from 'react-router-dom';

import { FOOTER_DEMO_NOTE } from '../app/copy';
import { buildNavItems } from '../app/navigation';
import type { SiteConfig } from '../config/site';
import { BrandMark } from './BrandMark';

interface SiteFooterProps {
  readonly config: SiteConfig;
}

export function SiteFooter({ config }: SiteFooterProps) {
  const navItems = buildNavItems(config);

  return (
    <footer className="border-t border-ink/10 bg-paper">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 text-ink">
            <BrandMark className="h-7 w-7 text-vermilion" />
            <span className="font-display text-xl font-semibold tracking-wide">{config.brand.name}</span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-ink/70">{FOOTER_DEMO_NOTE}</p>
          <p className="mt-2 text-sm text-ink/70">Дата снимка меню: {config.menuSnapshotDate}</p>
        </div>

        <nav aria-label="Навигация в подвале">
          <h2 className="font-display text-base font-semibold">Разделы</h2>
          <ul className="mt-2 text-sm">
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
            <li>
              <Link
                to="/privacy"
                className="inline-flex min-h-11 items-center text-ink/80 transition-colors hover:text-vermilion"
              >
                Политика и атрибуции
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-base font-semibold">Контакты</h2>
          <address className="mt-2 space-y-2 text-sm not-italic text-ink/80">
            <p>{config.brand.address}</p>
            <p>{config.brand.hours}</p>
            <ul className="space-y-1">
              {config.brand.phones.map((phone) => (
                <li key={phone.tel}>
                  <a href={phone.tel} className="inline-flex min-h-11 items-center hover:text-vermilion">
                    {phone.label}
                  </a>
                </li>
              ))}
            </ul>
          </address>
        </div>

        <div>
          <h2 className="font-display text-base font-semibold">Демо</h2>
          <ul className="mt-2 text-sm">
            <li>
              <a
                href={config.brand.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center text-ink/80 transition-colors hover:text-vermilion"
              >
                Адрес на карте
              </a>
            </li>
            {config.features.demoAdmin ? (
              <li>
                <Link
                  to="/admin"
                  className="inline-flex min-h-11 items-center text-ink/80 transition-colors hover:text-vermilion"
                >
                  Демо-админка
                </Link>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </footer>
  );
}
