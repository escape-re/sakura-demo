import { Link } from 'react-router-dom';

import { usePageTitle } from '../app/use-page-title';
import { BrandMark } from '../components/BrandMark';
import { ContactFacts } from '../components/ContactFacts';
import { DeliveryTerms } from '../components/DeliveryTerms';
import { MenuBlock } from '../components/menu/MenuBlock';
import { PhotoImage } from '../components/PhotoImage';
import type { SiteConfig } from '../config/site';
import { HERO_PHOTO } from '../menu';
import {
  formatReviewAverage,
  formatReviewsTotal,
  reviews,
  reviewsAggregate,
} from '../reviews';

const REVIEWS_PREVIEW_COUNT = 3;

interface HomePageProps {
  readonly config: SiteConfig;
}

/**
 * Home page: dark hero, the full menu block, delivery terms, reviews preview,
 * about and contacts. Counts come from the normalized menu, reviews from the
 * snapshot module; nothing is invented for marketing copy.
 */
export function HomePage({ config }: HomePageProps) {
  usePageTitle(config, 'Главная');

  const primaryPhone = config.brand.phones.at(0);

  return (
    <>
      <section
        aria-labelledby="home-hero-heading"
        className="relative isolate overflow-hidden bg-hero text-paper"
      >
        <PhotoImage
          photo={HERO_PHOTO}
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#131110_0%,rgba(19,17,16,0.92)_55%,rgba(19,17,16,0.82)_100%)]"
        />
        <div className="relative mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-4 py-16 sm:py-24">
          <p className="inline-flex items-center gap-3 font-display text-lg font-semibold tracking-[0.3em] text-paper/90 uppercase">
            <BrandMark className="h-8 w-8 shrink-0 text-vermilion" />
            {config.brand.name}
          </p>
          <h1
            id="home-hero-heading"
            tabIndex={-1}
            className="font-display text-4xl font-semibold leading-tight sm:text-6xl"
          >
            Доставка роллов
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-paper/80">
            {config.brand.name} — роллы, суши и сеты с доставкой по городу {config.brand.city}.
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
                href={`tel:${primaryPhone.tel}`}
                className="inline-flex min-h-11 items-center rounded-full border border-paper/40 px-5 text-sm font-medium text-paper transition-colors hover:border-paper"
              >
                Позвонить: {primaryPhone.label}
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <MenuBlock config={config} />

      <section
        aria-labelledby="home-delivery-heading"
        className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16"
      >
        <h2
          id="home-delivery-heading"
          className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
        >
          Доставка и самовывоз
        </h2>
        <div className="mt-6">
          <DeliveryTerms config={config} />
        </div>
      </section>

      {config.features.reviews ? (
        <section
          aria-labelledby="home-reviews-heading"
          className="border-y border-ink/10 bg-paper-raised"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2
                id="home-reviews-heading"
                className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
              >
                Отзывы
              </h2>
              <Link
                to="/reviews"
                className="inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline"
              >
                Все отзывы
              </Link>
            </div>
            <p className="mt-3 text-sm text-ink/70">
              {formatReviewAverage(reviewsAggregate.average)} из 5 ·{' '}
              {formatReviewsTotal(reviewsAggregate.total)} · {reviewsAggregate.source} · снимок от{' '}
              {reviewsAggregate.snapshotDate}
            </p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-3">
              {reviews.slice(0, REVIEWS_PREVIEW_COUNT).map((review) => (
                <li
                  key={review.id}
                  className="flex min-w-0 flex-col rounded-2xl border border-ink/10 bg-paper p-5"
                >
                  <blockquote className="text-sm leading-relaxed text-ink/80">
                    {review.text}
                  </blockquote>
                  <p className="mt-auto pt-3 text-xs leading-snug text-ink/70">
                    {review.author} · {review.date} · оценка {review.rating} из 5
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby="home-about-heading"
        className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16"
      >
        <h2
          id="home-about-heading"
          className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
        >
          О нас
        </h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink/80">
          «{config.brand.name}» — доставка роллов, суши и сетов по городу {config.brand.city}. Адрес
          кухни: {config.brand.address}. Часы работы: {config.brand.hours}.
        </p>
        <p className="mt-4">
          <Link
            to="/about"
            className="inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline"
          >
            Подробнее о нас
          </Link>
        </p>
      </section>

      <section
        aria-labelledby="home-contacts-heading"
        className="border-t border-ink/10 bg-paper-raised"
      >
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:py-16">
          <div>
            <h2
              id="home-contacts-heading"
              className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
            >
              Контакты
            </h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-ink/70">
              Позвоните, чтобы заказать традиционным способом, или посмотрите условия доставки на
              странице контактов.
            </p>
          </div>
          <div className="min-w-0">
            <ContactFacts config={config} />
            <p className="mt-4">
              <Link
                to="/contacts"
                className="inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline"
              >
                Все контакты
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
