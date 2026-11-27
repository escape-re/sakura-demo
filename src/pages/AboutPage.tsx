import { Link } from 'react-router-dom';

import { ContactFacts } from '../components/ContactFacts';
import { DeliveryTerms } from '../components/DeliveryTerms';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import { MENU_CATEGORIES } from '../menu';
import { reviews } from '../reviews';

interface AboutPageProps {
  readonly config: SiteConfig;
}

/**
 * About screen: public facts only — city, address, hours, phones, menu
 * categories and delivery terms. Reviews are quoted verbatim with a source
 * label while the reviews flag is on; nothing internal or invented is shown.
 */
export function AboutPage({ config }: AboutPageProps) {
  const quote = config.features.reviews ? reviews[0] : undefined;

  return (
    <Page
      config={config}
      title="О нас"
      lead={`«${config.brand.name}» — доставка роллов, суши и сетов по городу ${config.brand.city}. Здесь только публичные факты: адрес, часы, телефоны, меню и условия получения заказа.`}
    >
      <div className="space-y-10">
        <section aria-labelledby="about-contacts-heading">
          <h2
            id="about-contacts-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Контакты
          </h2>
          <div className="mt-4">
            <ContactFacts config={config} />
          </div>
        </section>

        <section aria-labelledby="about-menu-heading">
          <h2
            id="about-menu-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Меню
          </h2>
          <nav aria-label="Категории меню" className="mt-4">
            <ul className="flex flex-wrap gap-2">
              {MENU_CATEGORIES.map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/menu/${category.id}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-paper-raised px-4 text-sm font-medium text-ink transition-colors hover:border-ink"
                  >
                    {category.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </section>

        <section aria-labelledby="about-delivery-heading">
          <h2
            id="about-delivery-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Доставка и самовывоз
          </h2>
          <div className="mt-4">
            <DeliveryTerms config={config} />
          </div>
        </section>

        {quote ? (
          <section aria-labelledby="about-quote-heading">
            <h2
              id="about-quote-heading"
              className="font-display text-2xl font-semibold leading-tight text-ink"
            >
              Отзывы гостей
            </h2>
            <figure className="mt-4 max-w-2xl rounded-2xl border border-ink/10 bg-paper-raised p-5">
              <blockquote className="text-base leading-relaxed text-ink/80">
                {quote.text}
              </blockquote>
              <figcaption className="mt-3 text-sm leading-relaxed text-ink/70">
                {quote.author} · {quote.source}
              </figcaption>
            </figure>
            <p className="mt-4">
              <Link
                to="/reviews"
                className="inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline"
              >
                Все отзывы
              </Link>
            </p>
          </section>
        ) : null}
      </div>
    </Page>
  );
}
