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
  /** Provenance label shown next to every review. */
  readonly source: string;
}

/** Aggregate rating from the source site, frozen at the snapshot date. */
export interface ReviewsAggregate {
  readonly average: number;
  readonly total: number;
  readonly source: string;
  /** Date the aggregate was captured, `DD.MM.YYYY`. */
  readonly snapshotDate: string;
}
