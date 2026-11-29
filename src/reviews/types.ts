/** Public types for the published reviews dataset. */

export type ReviewRating = 1 | 2 | 3 | 4 | 5;

/** One published review, carried verbatim from the business's source site. */
export interface Review {
  readonly id: string;
  readonly author: string;
  /** Publication date exactly as shown on the source site, `DD.MM.YYYY`. */
  readonly date: string;
  readonly rating: ReviewRating;
  readonly text: string;
}

/** Aggregate rating across all published reviews. */
export interface ReviewsAggregate {
  readonly average: number;
  readonly total: number;
}
