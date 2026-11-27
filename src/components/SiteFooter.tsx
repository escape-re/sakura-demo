import { Link } from 'react-router-dom';

import { FOOTER_DEMO_NOTE } from '../app/copy';
import { buildNavItems } from '../app/navigation';
import type { SiteConfig } from '../config/site';
import { BrandMark } from './BrandMark';

interface SiteFooterProps {
  readonly config: SiteConfig;
}

const LINK_CLASS_NAME = 'inline-flex min-h-11 min-w-11 items-center text-ink/80 hover:underline';

/**
 * Site footer: brand, phones, address, hours, navigation that respects feature
 * flags, privacy and photo-credits links, menu snapshot date and a repeated
 * demo notice. The demo admin link appears only while its flag is on.
 */
export function SiteFooter({ config }: SiteFooterProps) {
  const navItems = buildNavItems(config);

  return (
    <footer className="border-t border-ink/10 bg-paper">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-ink">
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
                <Link to={item.to} className={LINK_CLASS_NAME}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/privacy" className={LINK_CLASS_NAME}>
                Политика конфиденциальности
              </Link>
            </li>
            <li>
              <Link to="/privacy#photo-credits" className={LINK_CLASS_NAME}>
                Атрибуции фотографий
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
                  <a href={`tel:${phone.tel}`} className={LINK_CLASS_NAME}>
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
                className={LINK_CLASS_NAME}
              >
                Адрес на карте
              </a>
            </li>
            {config.features.demoAdmin ? (
              <li>
                <Link to="/admin" className={LINK_CLASS_NAME}>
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
