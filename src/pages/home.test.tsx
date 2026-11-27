import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { type SiteConfig, presets } from '../config/site';
import { reviews } from '../reviews';
import { renderApp } from '../test/render-app';

const full = presets.full;

const categoryLinks = [
  { label: 'Суши', href: '/menu/sushi', count: '7 позиций' },
  { label: 'Роллы', href: '/menu/rolls', count: '97 позиций' },
  { label: 'Сеты', href: '/menu/sets', count: '39 позиций' },
] as const;

const firstSixSets = ['Сет №1', 'Сет №3', 'Веган', 'Сет №4', 'Сяке', 'Сет №2'] as const;

function main(): HTMLElement {
  return screen.getByRole('main');
}

function reviewsOff(): SiteConfig {
  return {
    ...full,
    features: { ...full.features, reviews: false },
  };
}

describe('home hero', () => {
  it('shows the wordmark, positioning, hours and a menu call to action', () => {
    renderApp({ config: full, route: '/' });

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    const hero = screen.getByRole('region', { name: 'Доставка роллов' });
    expect(within(hero).getByText(full.brand.name)).toBeVisible();
    expect(within(hero).getByText(new RegExp(full.brand.city))).toBeVisible();
    expect(within(hero).getByText(new RegExp(full.brand.hours))).toBeVisible();
    expect(within(hero).getByRole('link', { name: 'Перейти в меню' })).toHaveAttribute('href', '/menu');
  });
});

describe('home categories', () => {
  it('links the three categories with their item counts from the menu snapshot', () => {
    renderApp({ config: full, route: '/' });

    const categories = screen.getByRole('navigation', { name: 'Категории меню' });

    for (const { label, href, count } of categoryLinks) {
      const link = within(categories).getByRole('link', { name: new RegExp(label) });

      expect(link).toHaveAttribute('href', href);
      expect(within(link).getByText(count)).toBeVisible();
    }
  });
});

describe('home sets preview', () => {
  it('shows the first six sets in snapshot order without inventing hits', () => {
    renderApp({ config: full, route: '/' });

    const sets = screen.getByRole('region', { name: 'Сеты' });

    for (const name of firstSixSets) {
      const link = within(sets).getByRole('link', { name: new RegExp(name) });

      expect(link).toHaveAttribute('href', '/menu/sets');
      expect(within(link).getByText(name)).toBeVisible();
    }

    expect(within(sets).queryByText('Трио')).toBeNull();
  });
});

describe('home delivery and pickup', () => {
  it('shows the delivery and pickup conditions from the config', () => {
    renderApp({ config: full, route: '/' });

    const terms = screen.getByRole('region', { name: 'Доставка и самовывоз' });

    expect(within(terms).getByText(/Минимальный заказ — 300 ₽/)).toBeVisible();
    expect(within(terms).getByText(/Доставка бесплатна при заказе от 900 ₽/)).toBeVisible();
    expect(within(terms).getByText(/5-й микрорайон/)).toBeVisible();
    expect(within(terms).getByText(/40–70 минут/)).toBeVisible();
    expect(within(terms).getByText(/Самовывоз без минимального заказа и без надбавки/)).toBeVisible();
  });

  it('shows free city delivery without zones when the delivery zones flag is off', () => {
    renderApp({ config: presets['phone-only'], route: '/' });

    const terms = screen.getByRole('region', { name: 'Доставка и самовывоз' });

    expect(within(terms).getByText(/Доставка по городу бесплатная/)).toBeVisible();
    expect(within(terms).queryByText(/5-й микрорайон/)).toBeNull();
  });
});

describe('home reviews preview', () => {
  it('previews the aggregate and the first three reviews with a link to all reviews', () => {
    renderApp({ config: full, route: '/' });

    const preview = screen.getByRole('region', { name: 'Отзывы' });

    expect(within(preview).getByText(/4,3 из 5/)).toBeVisible();

    for (const review of reviews.slice(0, 3)) {
      expect(within(preview).getByText(review.text)).toBeVisible();
    }

    expect(within(preview).getByRole('link', { name: 'Все отзывы' })).toHaveAttribute('href', '/reviews');
  });

  it('hides the reviews preview when the reviews flag is off', () => {
    renderApp({ config: reviewsOff(), route: '/' });

    expect(screen.queryByRole('region', { name: 'Отзывы' })).toBeNull();
    expect(within(main()).queryByRole('link', { name: 'Все отзывы' })).toBeNull();
    expect(within(main()).queryByText(reviews[0]?.text ?? '')).toBeNull();
  });
});

describe('home about and contacts', () => {
  it('summarizes about with a link and contacts with real tel links', () => {
    renderApp({ config: full, route: '/' });

    const about = screen.getByRole('region', { name: 'О нас' });
    expect(within(about).getByRole('link', { name: 'Подробнее о нас' })).toHaveAttribute('href', '/about');

    const contacts = screen.getByRole('region', { name: 'Контакты' });
    expect(within(contacts).getByText(full.brand.address)).toBeVisible();
    expect(within(contacts).getByRole('link', { name: /Яндекс\.Картах/ })).toHaveAttribute(
      'href',
      full.brand.mapUrl,
    );

    for (const phone of full.brand.phones) {
      expect(within(contacts).getByRole('link', { name: phone.label })).toHaveAttribute(
        'href',
        `tel:${phone.tel}`,
      );
    }
  });
});
