import { Link } from 'react-router-dom';

import { usePageTitle } from '../app/use-page-title';
import { BrandMark } from '../components/BrandMark';
import { ContactFacts } from '../components/ContactFacts';
import { DeliveryTerms } from '../components/DeliveryTerms';
import { PhotoImage } from '../components/PhotoImage';
import type { SiteConfig } from '../config/site';
import { formatCount, formatPositionCount, formatRubles, formatWeight } from '../lib/format';
import {
  CATEGORY_PHOTOS,
  HERO_PHOTO,
  MENU_CATEGORIES,
  MENU_TOTAL_COUNT,
  menuItemsByCategory,
} from '../menu';
import {
  formatReviewAverage,
  formatReviewsTotal,
  reviews,
  reviewsAggregate,
} from '../reviews';

const SETS_PREVIEW_COUNT = 6;
const REVIEWS_PREVIEW_COUNT = 3;

interface HomePageProps {
  readonly config: SiteConfig;
}

function formatItemMeta(weight: number | null, count: number | null): string {
  return [
    weight === null ? null : formatWeight(weight),
    count === null ? null : formatCount(count),
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');
}

/**
 * Home page: dark hero, categories, first sets, delivery terms, reviews preview,
 * about and contacts. Counts and sets come from the normalized menu, reviews
 * from the snapshot module; nothing is invented for marketing copy.
 */
export function HomePage({ config }: HomePageProps) {
  usePageTitle(config, 'Главная');

  const primaryPhone = config.brand.phones.at(0);
  const categories = MENU_CATEGORIES.map((category) => ({
    category,
    count: menuItemsByCategory(category.id).length,
    photo: CATEGORY_PHOTOS[category.id],
  }));
  const setPreview = menuItemsByCategory('sets').slice(0, SETS_PREVIEW_COUNT);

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

      <section
        aria-labelledby="home-categories-heading"
        className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16"
      >
        <h2
          id="home-categories-heading"
          className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
        >
          Меню
        </h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/70">
          {formatPositionCount(MENU_TOTAL_COUNT)} по снимку меню от {config.menuSnapshotDate}.
          Выберите категорию.
        </p>
        <nav aria-label="Категории меню" className="mt-6">
          <ul className="grid gap-3 sm:grid-cols-3">
            {categories.map(({ category, count, photo }) => (
              <li key={category.id} className="min-w-0">
                <Link
                  to={`/menu/${category.id}`}
                  className="group flex h-full min-h-11 min-w-0 flex-col overflow-hidden rounded-2xl border border-ink/10 bg-paper-raised transition-colors hover:border-vermilion/50"
                >
                  <span className="block aspect-[4/3] w-full overflow-hidden bg-paper">
                    <PhotoImage
                      photo={photo}
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </span>
                  <span className="flex flex-1 flex-col p-4">
                    <span className="font-display text-xl font-semibold text-ink">
                      {category.label}
                    </span>
                    <span className="mt-1 text-sm text-ink/70">{formatPositionCount(count)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <section aria-labelledby="home-sets-heading" className="border-y border-ink/10 bg-paper-raised">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2
              id="home-sets-heading"
              className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl"
            >
              Сеты
            </h2>
            <Link
              to="/menu/sets"
              className="inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline"
            >
              Все сеты
            </Link>
          </div>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink/70">
            Первые шесть сетов в порядке снимка меню.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {setPreview.map((item) => (
              <li key={item.id} className="min-w-0">
                <Link
                  to="/menu/sets"
                  className="flex h-full min-h-11 flex-col rounded-2xl border border-ink/10 bg-paper p-4 transition-colors hover:border-vermilion/50"
                >
                  <span className="text-sm font-medium leading-snug break-words text-ink">
                    {item.name}
                  </span>
                  <span className="mt-1 text-xs leading-snug text-ink/70">
                    {formatItemMeta(item.weight, item.count)}
                  </span>
                  <span className="mt-auto pt-2 text-sm font-semibold text-ink">
                    {formatRubles(item.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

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
