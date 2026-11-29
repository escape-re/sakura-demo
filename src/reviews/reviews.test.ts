// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { reviews, reviewsAggregate } from './index';

const TOTAL = 51;
const SUM = 219;

const RATING_COUNTS = {
  1: 4,
  2: 2,
  3: 3,
  4: 8,
  5: 34,
} as const;

const FIRST_REVIEW = {
  id: '2311',
  author: 'Юлия',
  date: '12.09.2026',
  rating: 5,
  text: 'Сегодня заказала роллы впервые, все очень вкусно, ничего не разваливается и доставка была раньше намного что очень радует',
} as const;

const LAST_REVIEW = {
  id: '190',
  author: 'Евгений',
  date: '07.12.2016',
  rating: 5,
  text: 'Все очень вкусно и быстро. Спасибо.',
} as const;

function reviewById(id: string): (typeof reviews)[number] | undefined {
  return reviews.find((review) => review.id === id);
}

describe('published reviews', () => {
  it('contains all 51 reviews with unique ids', () => {
    expect(reviews).toHaveLength(TOTAL);
    expect(new Set(reviews.map((review) => review.id)).size).toBe(TOTAL);
  });

  it('keeps the source order from the newest review to the oldest', () => {
    const timestamps = reviews.map((review) => {
      const [day, month, year] = review.date.split('.');
      return Number(`${year}${month}${day}`);
    });

    expect(timestamps).toEqual([...timestamps].sort((left, right) => right - left));
  });

  it('starts with the newest review and ends with the oldest', () => {
    expect(reviews[0]).toEqual(FIRST_REVIEW);
    expect(reviews.at(-1)).toEqual(LAST_REVIEW);
  });

  it('keeps every review field verbatim and drops the provenance fields', () => {
    for (const review of reviews) {
      expect(Object.keys(review).sort()).toEqual(['author', 'date', 'id', 'rating', 'text']);
    }

    expect(reviewById('2470')?.text).toBe('Спасибо большое! Ролы былы очень вкусные');
    expect(reviewById('2624')?.text).toBe(
      'Очень вкусные роллы!девчонки приготовили за 30 мин,спасибо все замечательно!',
    );
    expect(reviewById('1346')?.text).toContain('мясную пицу');
    expect(reviewById('2311')?.text).not.toContain('пицц');
  });

  it('carries the published rating distribution, total and sum', () => {
    const distribution = reviews.reduce<Record<number, number>>((counts, review) => {
      counts[review.rating] = (counts[review.rating] ?? 0) + 1;
      return counts;
    }, {});

    expect(distribution).toEqual(RATING_COUNTS);
    expect(reviews.reduce((sum, review) => sum + review.rating, 0)).toBe(SUM);
  });

  it('publishes the 4,3 of 5 average by 51 reviews without source or snapshot date', () => {
    expect(reviewsAggregate).toEqual({ average: 4.3, total: TOTAL });
    expect(reviewsAggregate.average).toBe(Number((SUM / TOTAL).toFixed(1)));
  });
});
