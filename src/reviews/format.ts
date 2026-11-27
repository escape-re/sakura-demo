/** Display formatting for the reviews dataset; values stay integer-friendly. */

/** `4.3` → `4,3` (Russian decimal comma, one decimal place). */
export function formatReviewAverage(average: number): string {
  return average.toFixed(1).replace('.', ',');
}

/** Russian plural for the number of reviews: `51 отзыв`, `52 отзыва`, `55 отзывов`. */
export function formatReviewsTotal(total: number): string {
  const mod100 = total % 100;
  const mod10 = total % 10;

  let word = 'отзывов';
  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) {
      word = 'отзыв';
    } else if (mod10 >= 2 && mod10 <= 4) {
      word = 'отзыва';
    }
  }

  return `${total} ${word}`;
}
