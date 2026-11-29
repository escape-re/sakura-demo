import { Page } from '../components/Page';
import { StarRating } from '../components/StarRating';
import type { SiteConfig } from '../config/site';
import { formatReviewsTotal, reviews, reviewsAggregate } from '../reviews';

interface ReviewsPageProps {
  readonly config: SiteConfig;
}

/** All published reviews with author, date, stars and text, plus the aggregate. */
export function ReviewsPage({ config }: ReviewsPageProps) {
  return (
    <Page
      config={config}
      title="Отзывы"
      lead="51 отзыв гостей — текст, автор, дата и оценка сохранены дословно."
    >
      <p
        data-testid="reviews-aggregate"
        className="flex flex-wrap items-center gap-2 text-sm leading-relaxed text-ink/70"
      >
        <StarRating rating={reviewsAggregate.average} />
        <span>
          {' '}
          · {formatReviewsTotal(reviewsAggregate.total)}
        </span>
      </p>

      <ul aria-label="Список отзывов" className="mt-6 grid gap-4 sm:grid-cols-2">
        {reviews.map((review) => (
          <li key={review.id} className="min-w-0">
            <figure className="flex h-full flex-col rounded-2xl border border-ink/10 bg-paper-raised p-5">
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
    </Page>
  );
}
