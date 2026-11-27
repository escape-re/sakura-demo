/** Display formatting for the reviews dataset; values stay integer-friendly. */

import { formatCountNoun } from '../lib/format';

/** `4.3` → `4,3` (Russian decimal comma, one decimal place). */
export function formatReviewAverage(average: number): string {
  return average.toFixed(1).replace('.', ',');
}

/** Russian plural for the number of reviews: `51 отзыв`, `52 отзыва`, `55 отзывов`. */
export function formatReviewsTotal(total: number): string {
  return formatCountNoun(total, ['отзыв', 'отзыва', 'отзывов']);
}
