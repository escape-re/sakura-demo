import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import {
  formatReviewAverage,
  formatReviewsTotal,
  reviews,
  reviewsAggregate,
} from '../reviews';

interface ReviewsPageProps {
  readonly config: SiteConfig;
}

/** Published reviews verbatim, with author, date, rating, source and aggregate. */
export function ReviewsPage({ config }: ReviewsPageProps) {
  return (
    <Page
      config={config}
      title="Отзывы"
      lead="Опубликованные отзывы гостей перенесены с текущего сайта дословно: текст, автор и дата не изменены."
    >
      <p className="text-sm leading-relaxed text-ink/70">
        {formatReviewAverage(reviewsAggregate.average)} из 5 ·{' '}
        {formatReviewsTotal(reviewsAggregate.total)} · {reviewsAggregate.source} · снимок от{' '}
        {reviewsAggregate.snapshotDate}
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {reviews.map((review) => (
          <li key={review.id} className="min-w-0">
            <figure className="flex h-full flex-col rounded-2xl border border-ink/10 bg-paper-raised p-5">
              <blockquote className="text-sm leading-relaxed text-ink/80">{review.text}</blockquote>
              <figcaption className="mt-auto flex flex-wrap gap-x-2 gap-y-1 pt-3 text-xs leading-snug text-ink/70">
                <span className="font-medium text-ink">{review.author}</span>
                <span aria-hidden="true">·</span>
                <span>{review.date}</span>
                <span aria-hidden="true">·</span>
                <span>Оценка: {review.rating} из 5</span>
                <span aria-hidden="true">·</span>
                <span>{review.source}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Page>
  );
}
