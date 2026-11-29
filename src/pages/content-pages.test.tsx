import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DEMO_STRIP_TEXT } from '../app/copy';
import { type SiteConfig, presets } from '../config/site';
import { PHOTO_CREDIT_CHANGE_NOTE, PHOTO_CREDITS } from '../content/photo-credits';
import { REVIEW_SOURCE, reviews } from '../reviews';
import { renderApp } from '../test/render-app';

const full = presets.full;
const { brand } = full;

function reviewsOff(): SiteConfig {
  return {
    ...full,
    features: { ...full.features, reviews: false },
  };
}

function reviewsAndAdminOff(): SiteConfig {
  return {
    ...full,
    features: { ...full.features, reviews: false, demoAdmin: false },
  };
}

function expectTelLinks(scope: HTMLElement): void {
  for (const phone of brand.phones) {
    expect(within(scope).getByRole('link', { name: phone.label })).toHaveAttribute(
      'href',
      `tel:${phone.tel}`,
    );
  }
}

describe('about page', () => {
  it('states only public facts about the business', () => {
    renderApp({ config: full, route: '/about' });

    expect(screen.getByRole('heading', { level: 1, name: 'О нас' })).toBeVisible();
    const main = screen.getByRole('main');
    expect(within(main).getByText(brand.address)).toBeVisible();
    expect(within(main).getByText(new RegExp(brand.hours))).toBeVisible();
    expectTelLinks(main);

    const categories = screen.getByRole('navigation', { name: 'Категории меню' });
    expect(within(categories).getByRole('link', { name: 'Суши' })).toHaveAttribute('href', '/menu/sushi');
    expect(within(categories).getByRole('link', { name: 'Роллы' })).toHaveAttribute('href', '/menu/rolls');
    expect(within(categories).getByRole('link', { name: 'Сеты' })).toHaveAttribute('href', '/menu/sets');

    expect(screen.getByText(/Минимальный заказ — 300 ₽/)).toBeVisible();
    expect(screen.getByText(/Доставка по городу — 50 ₽, бесплатно от 900 ₽/)).toBeVisible();
    expect(screen.getByText(/Самовывоз без минимального заказа и без надбавки/)).toBeVisible();
  });

  it('quotes a published review with its source and drops it when reviews are off', () => {
    const { unmount } = renderApp({ config: full, route: '/about' });

    expect(screen.getByText(reviews[0]?.text ?? '')).toBeVisible();
    expect(screen.getAllByText(new RegExp(REVIEW_SOURCE)).length).toBeGreaterThan(0);

    unmount();

    renderApp({ config: reviewsOff(), route: '/about' });
    expect(screen.queryByText(reviews[0]?.text ?? '')).toBeNull();
  });
});

describe('contacts page', () => {
  it('shows both phones as tel links, address, hours, expected time and delivery terms', () => {
    renderApp({ config: full, route: '/contacts' });

    expect(screen.getByRole('heading', { level: 1, name: 'Контакты' })).toBeVisible();
    const main = screen.getByRole('main');
    expect(within(main).getByText(brand.address)).toBeVisible();
    expect(within(main).getByText(new RegExp(brand.hours))).toBeVisible();
    expectTelLinks(main);

    expect(screen.getByText(/40–70 минут/)).toBeVisible();
    expect(screen.getByText(/Минимальный заказ — 300 ₽/)).toBeVisible();
    expect(screen.getByText(/Доставка по городу — 50 ₽, бесплатно от 900 ₽/)).toBeVisible();
    expect(screen.getByText(/Самовывоз без минимального заказа и без надбавки/)).toBeVisible();
  });

  it('opens the address in Yandex Maps in a new tab without embedding a map', () => {
    renderApp({ config: full, route: '/contacts' });

    const mapLink = screen.getByRole('link', { name: /Яндекс\.Картах/ });
    expect(mapLink).toHaveAttribute('href', brand.mapUrl);
    expect(mapLink).toHaveAttribute('target', '_blank');
    expect(mapLink).toHaveAttribute('rel', 'noreferrer');

    expect(document.querySelector('iframe')).toBeNull();
  });
});

describe('reviews page', () => {
  it('lists the six published reviews verbatim with author, date, rating and source', () => {
    renderApp({ config: full, route: '/reviews' });

    expect(screen.getByRole('heading', { level: 1, name: 'Отзывы' })).toBeVisible();

    for (const review of reviews) {
      expect(screen.getByText(review.text)).toBeVisible();
      expect(screen.getByText(review.author)).toBeVisible();
      expect(screen.getAllByText(review.date).length).toBeGreaterThan(0);
    }

    expect(screen.getAllByText('Отзыв с sakurakam.com')).toHaveLength(reviews.length);
    expect(screen.getAllByText(/Оценка: 5 из 5/)).toHaveLength(reviews.length);
  });

  it('shows the aggregate with its source and the reviews snapshot date', () => {
    renderApp({ config: full, route: '/reviews' });

    const aggregate = screen.getByText(/4,3 из 5/);

    expect(aggregate).toHaveTextContent(/51 отзыв/);
    expect(aggregate).toHaveTextContent(/sakurakam\.com/);
    expect(aggregate).toHaveTextContent(/27\.11\.2026/);
  });

  it('returns 404 when the reviews flag is off', () => {
    renderApp({ config: reviewsOff(), route: '/reviews' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.queryByText(reviews[0]?.text ?? '')).toBeNull();
  });
});

describe('privacy page', () => {
  it('explains the demo, localStorage, no server and no card data, with no analytics section', () => {
    renderApp({ config: full, route: '/privacy' });

    expect(screen.getByRole('heading', { level: 1, name: /Политик/ })).toBeVisible();
    expect(screen.getAllByText(/localStorage/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/сервер/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/карт/i).length).toBeGreaterThan(0);
    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Какие данные остаются в браузере',
      'Нет сервера и передачи заказов',
      'Данные банковской карты',
      'Атрибуции фотографий',
    ]);
  });

  it('names localStorage for the cart and orders and sessionStorage for the drafts', () => {
    renderApp({ config: full, route: '/privacy' });

    const main = screen.getByRole('main');
    const local = within(main).getByText(/localStorage/);
    const session = within(main).getByText(/sessionStorage/);

    expect(local).toHaveTextContent(/корзин/i);
    expect(local).toHaveTextContent(/демо-заказ/i);
    expect(session).toHaveTextContent(/черновик/i);
    expect(session).toHaveTextContent(/демо-платеж/i);
  });

  it('lists all four photo attributions with licence and source links', () => {
    renderApp({ config: full, route: '/privacy' });

    const credits = document.getElementById('photo-credits');
    const heading = screen.getByRole('heading', { name: 'Атрибуции фотографий' });

    expect(credits).not.toBeNull();
    expect(credits?.contains(heading)).toBe(true);

    const scope = within(credits as HTMLElement);
    expect(scope.getAllByText(/Wikimedia Commons/).length).toBeGreaterThan(0);
    expect(scope.getByText(PHOTO_CREDIT_CHANGE_NOTE)).toBeVisible();
    expect(scope.getAllByText(/CC BY-SA/u).length).toBeGreaterThan(0);

    for (const credit of PHOTO_CREDITS) {
      const row = scope.getByText(credit.title).closest('li');
      expect(row, `missing attribution row for ${credit.slug}`).not.toBeNull();

      const rowScope = within(row as HTMLElement);
      expect(rowScope.getByText(credit.author)).toBeVisible();
      expect(rowScope.getByRole('link', { name: credit.licence })).toHaveAttribute(
        'href',
        credit.licenceUrl,
      );
      expect(rowScope.getByRole('link', { name: /Страница на Wikimedia Commons/ })).toHaveAttribute(
        'href',
        credit.sourceUrl,
      );
    }
  });
});

describe('not found page', () => {
  it('explains the situation and leads back to the home page and the menu', () => {
    renderApp({ config: full, route: '/broken-link' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.getByText(/Проверьте ссылку/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'В меню' })).toHaveAttribute('href', '/menu');
    expect(screen.getByText(DEMO_STRIP_TEXT)).toBeVisible();
  });
});

describe('footer', () => {
  it('shows brand, contacts with tel links, navigation, policy, photo credits and snapshot date', () => {
    renderApp({ config: full, route: '/' });

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).getByText(brand.name)).toBeVisible();
    expect(within(footer).getByText(brand.address)).toBeVisible();
    expect(within(footer).getByText(brand.hours)).toBeVisible();
    expect(within(footer).getByText(/27\.11\.2026/)).toBeVisible();

    expectTelLinks(footer);

    expect(within(footer).getByRole('link', { name: 'Отзывы' })).toHaveAttribute('href', '/reviews');
    expect(within(footer).getByRole('link', { name: 'Политика конфиденциальности' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(within(footer).getByRole('link', { name: 'Атрибуции фотографий' })).toHaveAttribute(
      'href',
      '/privacy#photo-credits',
    );
    expect(within(footer).getByRole('link', { name: 'Демо-админка' })).toHaveAttribute('href', '/admin');
  });

  it('hides the reviews navigation and the demo admin link when the flags are off', () => {
    renderApp({ config: reviewsAndAdminOff(), route: '/' });

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).queryByRole('link', { name: 'Отзывы' })).toBeNull();
    expect(within(footer).queryByRole('link', { name: 'Демо-админка' })).toBeNull();
  });
});
