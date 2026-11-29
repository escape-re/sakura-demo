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
 * Site footer: three columns — brand with the demo note and the site documents,
 * sections that respect feature flags, and contacts. The demo admin link and
 * the document links sit under the demo note; the admin link appears only while
 * its flag is on.
 */
export function SiteFooter({ config }: SiteFooterProps) {
  const navItems = buildNavItems(config);

  return (
    <footer className="border-t border-ink/10 bg-footer">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-ink">
            <BrandMark className="h-7 w-7 text-vermilion" />
            <span className="font-display text-xl font-semibold tracking-wide">{config.brand.name}</span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-ink/70">{FOOTER_DEMO_NOTE}</p>
          {config.features.demoAdmin ? (
            <p className="mt-2">
              <Link to="/admin" className={LINK_CLASS_NAME}>
                Демо-админка
              </Link>
            </p>
          ) : null}
          <nav aria-label="Документы сайта" className="mt-2">
            <ul className="text-sm">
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
        </div>

        <nav aria-label="Навигация в подвале" className="lg:pl-12">
          <h2 className="font-display text-base font-semibold">Разделы</h2>
          <ul className="mt-2 text-sm">
            {navItems.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={LINK_CLASS_NAME}>
                  {item.label}
                </Link>
              </li>
            ))}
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
      </div>
    </footer>
  );
}
