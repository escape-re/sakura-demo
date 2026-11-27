// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { reviews, reviewsAggregate } from './index';

const published = [
  {
    author: 'Юлия',
    date: '12.09.2026',
    text: 'Сегодня заказала роллы впервые, все очень вкусно, ничего не разваливается и доставка была раньше намного что очень радует',
  },
  {
    author: 'Стас',
    date: '12.09.2026',
    text: 'Спасибо большое! Ролы былы очень вкусные',
  },
  {
    author: 'Элеонора',
    date: '12.09.2026',
    text: 'Роллы бомбические! Повара знают своë дело и делают его на совесть. Сделали всë быстро и качественно. Спасибо!',
  },
  {
    author: 'Наталия',
    date: '12.09.2026',
    text: 'Очень вкусные роллы!девчонки приготовили за 30 мин,спасибо все замечательно!',
  },
  {
    author: 'Анастасия',
    date: '25.10.2023',
    text: 'Всегда заказываю только у них, оооочень вкусные сеты, всем советую, доставка попой долгая. Но оно того стоит',
  },
  {
    author: 'Марина',
    date: '25.10.2023',
    text: 'Самые вкусные роллы на моей памяти, доставка быстрая. Жирный лайк',
  },
] as const;

describe('published reviews', () => {
  it('contains exactly the six reviews in the published order', () => {
    expect(reviews.map((review) => review.author)).toEqual(published.map((review) => review.author));
  });

  it.each(published.map((review, index) => ({ ...review, index })))(
    'keeps the $author review verbatim with date, rating and source',
    ({ index, author, date, text }) => {
      const review = reviews[index];

      expect(review).toMatchObject({ author, date, text, rating: 5 });
      expect(review?.source).toBe('Отзыв с sakurakam.com');
    },
  );

  it('carries the 4,3 of 5 aggregate by 51 reviews with source and snapshot date', () => {
    expect(reviewsAggregate.average).toBe(4.3);
    expect(reviewsAggregate.total).toBe(51);
    expect(reviewsAggregate.source).toBe('sakurakam.com');
    expect(reviewsAggregate.snapshotDate).toBe('27.11.2026');
  });
});
