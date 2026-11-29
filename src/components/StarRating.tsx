import { formatReviewAverage } from '../reviews/format';
import type { ReviewRating } from '../reviews/types';

const MAX_RATING = 5;
const STAR_INDEXES = [0, 1, 2, 3, 4] as const;

/** Tone per whole rating: warm for five stars, red for the lowest. */
const STAR_TONES: Record<ReviewRating, string> = {
  5: '#FFC107',
  4: '#FFA000',
  3: '#F57C00',
  2: '#E53935',
  1: '#C62828',
};

interface StarIconProps {
  readonly className?: string;
}

function StarIcon({ className }: StarIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z" />
    </svg>
  );
}

/** `5` → `5`, `4.3` → `4,3`: whole ratings stay whole, averages keep one digit. */
function formatRatingValue(rating: number): string {
  return Number.isInteger(rating) ? String(rating) : formatReviewAverage(rating);
}

interface StarRatingProps {
  /** Rating from 0 to 5; fractions fill the last star partially. */
  readonly rating: number;
  readonly className?: string;
}

/**
 * Five stars with a fractional fill and the rating out of five on the right.
 * The tone follows the rounded rating, and the whole control is one labelled
 * image for assistive technology.
 */
export function StarRating({ rating, className }: StarRatingProps) {
  const value = Math.min(MAX_RATING, Math.max(0, rating));
  const tone = STAR_TONES[Math.min(MAX_RATING, Math.max(1, Math.round(value))) as ReviewRating];
  const label = `${formatRatingValue(value)} из ${MAX_RATING}`;

  return (
    <span
      role="img"
      aria-label={`Оценка ${label}`}
      className={['inline-flex items-center gap-2', className].filter(Boolean).join(' ')}
    >
      <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-0.5">
        {STAR_INDEXES.map((index) => {
          const fill = Math.min(1, Math.max(0, value - index));

          return (
            <span key={index} className="relative inline-block h-4 w-4">
              <StarIcon className="h-4 w-4 text-ink opacity-20" />
              {fill > 0 ? (
                <span
                  data-star-fill=""
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ color: tone, width: `${Math.round(fill * 1000) / 10}%` }}
                >
                  <StarIcon className="h-4 w-4" />
                </span>
              ) : null}
            </span>
          );
        })}
      </span>
      <span aria-hidden="true" className="whitespace-nowrap text-xs font-medium text-ink/80">
        {label}
      </span>
    </span>
  );
}
