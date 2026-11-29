import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DEMO_STRIP_TEXT, FOOTER_DEMO_NOTE } from '../app/copy';
import { type SiteConfig, presets } from '../config/site';
import { PHOTO_CREDIT_CHANGE_NOTE, PHOTO_CREDITS } from '../content/photo-credits';
import { reviews } from '../reviews';
import { renderApp } from '../test/render-app';

vi.mock('maplibre-gl', async () => {
  const { maplibreMockModule } = await import('../test/maplibre-mock');

  return {
    ...maplibreMockModule(),
    // jsdom has no WebGL, so the real map cannot start and MapCard must fall back.
    Map: class {
      constructor() {
        throw new Error('WebGL is not available in jsdom');
      }
    },
  };
});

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

describe('info page', () => {
  it('combines public facts, delivery terms and the map block', () => {
    renderApp({ config: full, route: '/info' });

    expect(screen.getByRole('heading', { level: 1, name: 'О нас и контакты' })).toBeVisible();
    const main = screen.getByRole('main');
    expect(within(main).getAllByText(brand.address).length).toBeGreaterThan(0);
    expect(within(main).getAllByText(new RegExp(brand.hours)).length).toBeGreaterThan(0);
    expectTelLinks(main);

    expect(screen.getAllByText(/40–70 минут/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Минимальный заказ — 300 ₽/)).toBeVisible();
    expect(screen.getByText(/Доставка по городу — 50 ₽, бесплатно от 900 ₽/)).toBeVisible();
    expect(screen.getByText(/Самовывоз без минимального заказа и без надбавки/)).toBeVisible();
  });

  it('falls back to the address block when the map cannot start, with no empty map box', async () => {
    renderApp({ config: full, route: '/info' });

    const map = screen.getByRole('region', { name: 'Карта' });
    const fallback = await within(map).findByTestId('map-fallback');

    expect(within(fallback).getByText('Карта не загрузилась')).toBeVisible();
    expect(within(fallback).getByText(brand.address)).toBeVisible();
    expect(within(fallback).getByText(new RegExp(brand.hours))).toBeVisible();

    const route = within(fallback).getByRole('link', { name: 'Построить маршрут' });
    expect(route).toHaveAttribute('href', brand.mapUrl);
    expect(route).toHaveAttribute('target', '_blank');
    expect(route).toHaveAttribute('rel', 'noreferrer');

    expect(within(map).getByRole('link', { name: /© OpenStreetMap contributors/ })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright',
    );
    expect(screen.queryByTestId('map')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });
});

describe('reviews page', () => {
  it('pages through all 51 published reviews verbatim, ten per page', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/reviews' });

    expect(screen.getByRole('heading', { level: 1, name: 'Отзывы' })).toBeVisible();
    expect(reviews).toHaveLength(51);

    const list = screen.getByRole('list', { name: 'Список отзывов' });
    const previous = screen.getByRole('button', { name: 'Предыдущая страница' });
    const next = screen.getByRole('button', { name: 'Следующая страница' });

    expect(previous).toBeDisabled();
    expect(screen.getByText('Страница 1 из 6')).toBeVisible();

    for (let page = 0; page < 6; page += 1) {
      const expected = reviews.slice(page * 10, page * 10 + 10);

      expect(within(list).getAllByRole('listitem')).toHaveLength(expected.length);
      expect(screen.getByText(`Страница ${page + 1} из 6`)).toBeVisible();

      for (const review of expected) {
        const item = within(list).getByText(review.text).closest('li');
        expect(item, `missing card for review ${review.id}`).not.toBeNull();

        const card = within(item as HTMLElement);
        expect(card.getByText(review.author)).toBeVisible();
        expect(card.getByText(review.date)).toBeVisible();
        expect(card.getByRole('img', { name: `Оценка ${review.rating} из 5` })).toBeVisible();
      }

      if (page < 5) {
        await user.click(next);
      }
    }

    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();

    await user.click(previous);
    expect(screen.getByText('Страница 5 из 6')).toBeVisible();
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);
  });

  it('shows the 4,3 of 5 aggregate by 51 reviews without a source or a snapshot date', () => {
    renderApp({ config: full, route: '/reviews' });

    const aggregate = screen.getByTestId('reviews-aggregate');

    expect(aggregate).toHaveTextContent(/4,3 из 5\s*·\s*51 отзыв/u);
    expect(within(aggregate).getByRole('img', { name: 'Оценка 4,3 из 5' })).toBeVisible();
    expect(screen.queryByText(/sakurakam/iu)).toBeNull();
    expect(screen.queryByText(/снимок/iu)).toBeNull();
    expect(screen.queryByText(/27\.11\.2026/u)).toBeNull();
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
      'Карта и тайлы OpenStreetMap',
      'Атрибуции фотографий',
    ]);
  });

  it('explains map tiles, the tile host and the visitor IP address', () => {
    renderApp({ config: full, route: '/privacy' });

    const section = screen
      .getByRole('heading', { name: 'Карта и тайлы OpenStreetMap' })
      .closest('section');

    expect(section).not.toBeNull();
    expect(section).toHaveTextContent(/OpenStreetMap/);
    expect(section).toHaveTextContent(/tiles\.openfreemap\.org/);
    expect(section).toHaveTextContent(/IP-адрес/);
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
  it('shows three columns, the demo note and contacts without the menu snapshot date', () => {
    renderApp({ config: full, route: '/' });

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).getByText(brand.name)).toBeVisible();
    expect(within(footer).getByText(FOOTER_DEMO_NOTE)).toBeVisible();
    expect(within(footer).getByText(brand.address)).toBeVisible();
    expect(within(footer).getByText(brand.hours)).toBeVisible();
    expectTelLinks(footer);

    expect(within(footer).getByRole('heading', { name: 'Разделы' })).toBeVisible();
    expect(within(footer).getByRole('heading', { name: 'Контакты' })).toBeVisible();
    expect(within(footer).queryByRole('heading', { name: 'Демо' })).toBeNull();

    const sections = within(footer).getByRole('navigation', { name: 'Навигация в подвале' });
    expect(within(sections).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Меню',
      'Отзывы',
      'О нас',
    ]);
    expect(within(footer).getByRole('link', { name: 'Меню' })).toHaveAttribute('href', '/#menu');
    expect(within(footer).getByRole('link', { name: 'Отзывы' })).toHaveAttribute('href', '/reviews');
    expect(within(footer).getByRole('link', { name: 'О нас' })).toHaveAttribute('href', '/info');
    expect(within(footer).queryByRole('link', { name: 'Контакты' })).toBeNull();

    const documents = within(footer).getByRole('navigation', { name: 'Документы сайта' });
    expect(within(documents).getAllByRole('link')).toHaveLength(2);
    expect(within(documents).getByRole('link', { name: 'Политика конфиденциальности' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(within(documents).getByRole('link', { name: 'Атрибуции фотографий' })).toHaveAttribute(
      'href',
      '/privacy#photo-credits',
    );
    expect(within(sections).queryByRole('link', { name: 'Политика конфиденциальности' })).toBeNull();
    expect(within(sections).queryByRole('link', { name: 'Атрибуции фотографий' })).toBeNull();

    expect(within(footer).queryByText(/Дата снимка меню/)).toBeNull();
    expect(within(footer).queryByText(/27\.11\.2026/)).toBeNull();
    expect(within(footer).queryByRole('link', { name: 'Адрес на карте' })).toBeNull();
  });

  it('places the demo admin link right under the demo note', () => {
    renderApp({ config: full, route: '/' });

    const footer = screen.getByRole('contentinfo');
    const note = within(footer).getByText(FOOTER_DEMO_NOTE);
    const admin = within(footer).getByRole('link', { name: 'Демо-админка' });
    const documents = within(footer).getByRole('navigation', { name: 'Документы сайта' });

    expect(note.parentElement).toContainElement(admin);
    expect(note.compareDocumentPosition(admin) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(admin.compareDocumentPosition(documents) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(documents.parentElement).toBe(note.parentElement);
  });

  it('hides the reviews navigation and the demo admin link when the flags are off', () => {
    renderApp({ config: reviewsAndAdminOff(), route: '/' });

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).queryByRole('link', { name: 'Отзывы' })).toBeNull();
    expect(within(footer).queryByRole('link', { name: 'Демо-админка' })).toBeNull();
    expect(within(footer).getByRole('link', { name: 'О нас' })).toHaveAttribute('href', '/info');
  });
});
