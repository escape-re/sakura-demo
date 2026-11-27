/**
 * Published reviews from `raw/otzyvy.html`, stored verbatim.
 *
 * Text, author, date and rating are copied exactly as published; typos are part
 * of the source and are not corrected. The aggregate is frozen at the snapshot
 * date instead of being recomputed from these six reviews.
 */

import type { Review, ReviewsAggregate } from './types';

/** Provenance label required next to every review. */
export const REVIEW_SOURCE = 'Отзыв с sakurakam.com';

export const reviews: readonly Review[] = [
  {
    id: 'yuliya',
    author: 'Юлия',
    date: '12.09.2026',
    rating: 5,
    text: 'Сегодня заказала роллы впервые, все очень вкусно, ничего не разваливается и доставка была раньше намного что очень радует',
    source: REVIEW_SOURCE,
  },
  {
    id: 'stas',
    author: 'Стас',
    date: '12.09.2026',
    rating: 5,
    text: 'Спасибо большое! Ролы былы очень вкусные',
    source: REVIEW_SOURCE,
  },
  {
    id: 'eleonora',
    author: 'Элеонора',
    date: '12.09.2026',
    rating: 5,
    text: 'Роллы бомбические! Повара знают своë дело и делают его на совесть. Сделали всë быстро и качественно. Спасибо!',
    source: REVIEW_SOURCE,
  },
  {
    id: 'nataliya',
    author: 'Наталия',
    date: '12.09.2026',
    rating: 5,
    text: 'Очень вкусные роллы!девчонки приготовили за 30 мин,спасибо все замечательно!',
    source: REVIEW_SOURCE,
  },
  {
    id: 'anastasiya',
    author: 'Анастасия',
    date: '25.10.2023',
    rating: 5,
    text: 'Всегда заказываю только у них, оооочень вкусные сеты, всем советую, доставка попой долгая. Но оно того стоит',
    source: REVIEW_SOURCE,
  },
  {
    id: 'marina',
    author: 'Марина',
    date: '25.10.2023',
    rating: 5,
    text: 'Самые вкусные роллы на моей памяти, доставка быстрая. Жирный лайк',
    source: REVIEW_SOURCE,
  },
];

export const reviewsAggregate: ReviewsAggregate = {
  average: 4.3,
  total: 51,
  source: 'sakurakam.com',
  snapshotDate: '27.11.2026',
};
