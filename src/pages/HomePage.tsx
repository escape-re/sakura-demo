import { Link } from 'react-router-dom';

import { usePageTitle } from '../app/use-page-title';
import { BrandMark } from '../components/BrandMark';
import type { SiteConfig } from '../config/site';

interface HomePageProps {
  readonly config: SiteConfig;
}

/** Placeholder home page: hero, brand and routes into the demo. */
export function HomePage({ config }: HomePageProps) {
  usePageTitle(config, 'Главная');
  const primaryPhone = config.brand.phones.at(0);

  return (
    <section className="bg-hero text-paper">
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-6 px-4 py-16 sm:py-24">
        <BrandMark className="h-14 w-14 text-vermilion" />
        <h1 tabIndex={-1} className="font-display text-4xl font-semibold leading-tight sm:text-6xl">
          Доставка роллов
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-paper/80">
          {config.brand.name} · {config.brand.city}. Демонстрационная версия сайта: меню, корзина и
          оформление заказа появятся на следующих шагах.
        </p>
        <p className="text-sm text-paper/70">Часы работы: {config.brand.hours}</p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/menu"
            className="inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-paper hover:text-ink"
          >
            Перейти в меню
          </Link>
          {primaryPhone ? (
            <a
              href={primaryPhone.tel}
              className="inline-flex min-h-11 items-center rounded-full border border-paper/40 px-5 text-sm font-medium text-paper transition-colors hover:border-paper"
            >
              {primaryPhone.label}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
