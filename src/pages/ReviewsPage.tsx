import { useState } from 'react';

import { Page } from '../components/Page';
import { StarRating } from '../components/StarRating';
import type { SiteConfig } from '../config/site';
import { formatReviewsTotal, reviews, reviewsAggregate } from '../reviews';

const REVIEWS_PER_PAGE = 10;

interface ReviewsPageProps {
  readonly config: SiteConfig;
}

/** Published reviews in a one-column pager, plus the aggregate. */
export function ReviewsPage({ config }: ReviewsPageProps) {
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(reviews.length / REVIEWS_PER_PAGE);
  const start = page * REVIEWS_PER_PAGE;
  const visibleReviews = reviews.slice(start, start + REVIEWS_PER_PAGE);
  const previousDisabled = page === 0;
  const nextDisabled = page >= pageCount - 1;

  return (
    <Page config={config} title="Отзывы">
      <p
        data-testid="reviews-aggregate"
        className="flex flex-wrap items-center gap-2 text-sm leading-relaxed text-ink/70"
      >
        <StarRating rating={reviewsAggregate.average} />
        <span>
          {' '}
          · {formatReviewsTotal(reviewsAggregate.total)}
        </span>
        <span className="ml-auto text-xs text-ink/70" aria-live="polite">
          {`Страница ${page + 1} из ${pageCount}`}
        </span>
      </p>

      <div className="mt-4 flex items-start gap-2 sm:gap-4">
        <PagerButton
          direction="previous"
          disabled={previousDisabled}
          onClick={() => setPage((current) => Math.max(0, current - 1))}
        />

        <ul aria-label="Список отзывов" className="grid min-w-0 flex-1 gap-4">
          {visibleReviews.map((review) => (
            <li key={review.id} className="min-w-0">
              <figure className="flex h-full min-h-40 flex-col rounded-2xl border border-ink/10 bg-paper-raised p-5 sm:p-6">
                <figcaption className="font-medium text-ink">{review.author}</figcaption>
                <StarRating rating={review.rating} className="mt-2" />
                <blockquote className="mt-3 text-sm leading-relaxed text-ink/80">
                  {review.text}
                </blockquote>
                <p className="mt-auto pt-3 text-xs text-ink/70">{review.date}</p>
              </figure>
            </li>
          ))}
        </ul>

        <PagerButton
          direction="next"
          disabled={nextDisabled}
          onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
        />
      </div>
    </Page>
  );
}

interface PagerButtonProps {
  readonly direction: 'previous' | 'next';
  readonly disabled: boolean;
  readonly onClick: () => void;
}

function PagerButton({ direction, disabled, onClick }: PagerButtonProps) {
  const isPrevious = direction === 'previous';

  return (
    <button
      type="button"
      aria-label={isPrevious ? 'Предыдущая страница' : 'Следующая страница'}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/20 bg-paper-raised text-lg text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-35"
    >
      <span aria-hidden="true">{isPrevious ? '←' : '→'}</span>
    </button>
  );
}
