import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { type SiteConfig, presets } from '../config/site';
import { MENU_TOTAL_COUNT, menuItems } from '../menu';
import { reviews } from '../reviews';
import { renderApp } from '../test/render-app';

const full = presets.full;

const CATEGORY_SECTIONS = [
  { id: 'sushi', label: 'Суши', count: 7 },
  { id: 'rolls', label: 'Роллы', count: 97 },
  { id: 'sets', label: 'Сеты', count: 39 },
] as const;

const ROLL_SUBCATEGORIES = [
  { id: 'klassicheskie', label: 'Классические' },
  { id: 'slozhnye', label: 'Сложные' },
  { id: 'zharenye', label: 'Жареные' },
  { id: 'zapechenye', label: 'Запечённые' },
] as const;

const MENU_INTRO =
  'Суши, роллы и сеты — 143 позиции. Цены, веса и состав — как в меню ресторана.';

/** Cards expose the dish, weight/count and price; add controls end with their own label. */
function itemCards(): HTMLElement[] {
  return screen.getAllByRole('button', { name: /, [\d\s]+ ₽$/u });
}

/** Finds the card by its accessible name: dish, weight/count and price. */
function menuCard(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^${name}, `) });
}

function section(id: string): HTMLElement {
  const element = document.getElementById(id);

  if (element === null) {
    throw new Error(`Missing menu anchor #${id}`);
  }

  return element;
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
    expect(within(hero).getByRole('link', { name: 'Перейти в меню' })).toHaveAttribute(
      'href',
      '/menu',
    );
  });
});

describe('home menu block', () => {
  it('introduces the whole menu with the agreed copy and no category tiles above it', () => {
    renderApp({ config: full, route: '/' });

    expect(screen.getByText(MENU_INTRO)).toBeVisible();
    expect(MENU_TOTAL_COUNT).toBe(143);

    const menu = section('menu');
    expect(menu).toContainElement(screen.getByRole('heading', { level: 2, name: 'Меню' }));
    expect(
      screen.queryByRole('navigation', { name: 'Плитки категорий' }),
    ).toBeNull();
  });

  it('offers a sticky chip row that links each category anchor', () => {
    renderApp({ config: full, route: '/' });

    const chips = screen.getByRole('navigation', { name: 'Категории меню' });

    for (const { id, label } of CATEGORY_SECTIONS) {
      expect(within(chips).getByRole('link', { name: label })).toHaveAttribute(
        'href',
        `/#menu-${id}`,
      );
    }
  });

  it('renders three category sections with banners, anchors and item counts', () => {
    renderApp({ config: full, route: '/' });

    for (const { id, label, count } of CATEGORY_SECTIONS) {
      const element = section(`menu-${id}`);
      const heading = within(element).getByRole('heading', { level: 3, name: label });

      expect(heading).toBeVisible();
      expect(within(element).getByText(`${count} позиций`)).toBeVisible();
      expect(element.querySelectorAll('img')).toHaveLength(1);
      expect(within(element).getAllByRole('button', { name: /, [\d\s]+ ₽$/u })).toHaveLength(
        count,
      );
    }
  });

  it('groups rolls under text subheadings with their own anchors', () => {
    renderApp({ config: full, route: '/' });

    for (const { id, label } of ROLL_SUBCATEGORIES) {
      const element = section(`menu-rolls-${id}`);
      expect(within(element).getByRole('heading', { level: 4, name: label })).toBeVisible();

      const expected = menuItems.filter(
        (item) => item.category === 'rolls' && item.subcategory === id,
      ).length;
      expect(
        within(element).getAllByRole('button', { name: /, [\d\s]+ ₽$/u }),
      ).toHaveLength(expected);
    }

    expect(document.getElementById('menu-sushi-klassicheskie')).toBeNull();
    expect(document.getElementById('menu-sets-zharenye')).toBeNull();
  });

  it('renders all 143 cards in the three sections', () => {
    renderApp({ config: full, route: '/' });

    expect(itemCards()).toHaveLength(143);

    const total = CATEGORY_SECTIONS.reduce(
      (sum, { id }) =>
        sum +
        within(section(`menu-${id}`)).getAllByRole('button', { name: /, [\d\s]+ ₽$/u }).length,
      0,
    );
    expect(total).toBe(143);
  });

  it('shows the branded placeholder with the caption on every card and no dish photos', () => {
    renderApp({ config: full, route: '/' });

    expect(screen.getAllByText('Здесь ваше фото')).toHaveLength(143);
    expect(document.querySelectorAll('img')).toHaveLength(4);
    expect(screen.getAllByRole('img').filter((element) => element.tagName === 'IMG')).toHaveLength(
      1,
    );
  });
});

describe('home menu cards', () => {
  it('names the card by its visible text and keeps the placeholder decorative', () => {
    renderApp({ config: full, route: '/' });

    const card = menuCard('Чука салат');

    expect(card).toHaveAccessibleName('Чука салат, 170 г, 250 ₽');
    expect(within(card).queryByRole('img')).toBeNull();
    expect(within(card).getByText('Здесь ваше фото')).toBeVisible();
  });

  it('shows the name, weight and price', () => {
    renderApp({ config: full, route: '/' });

    const card = menuCard('Чука салат');
    expect(within(card).getByText('Чука салат')).toBeVisible();
    expect(within(card).getByText('170 г')).toBeVisible();
    expect(within(card).getByText('250 ₽')).toBeVisible();
  });

  it('shows the count when an item has no weight', () => {
    renderApp({ config: full, route: '/' });

    const card = menuCard('Креветки в темпуре');
    expect(within(card).getByText('6 шт.')).toBeVisible();
    expect(within(card).queryByText(/^\d+ г$/)).toBeNull();
  });

  it('shows weight and count for sets', () => {
    renderApp({ config: full, route: '/' });

    const card = menuCard('Сет №1');
    expect(within(card).getByText(/300 г/)).toBeVisible();
    expect(within(card).getByText(/18 шт\./)).toBeVisible();
    expect(within(card).getByText('530 ₽')).toBeVisible();
  });
});

describe('home menu item dialog', () => {
  it('opens from a card and shows the composition, weight and price', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    await user.click(menuCard('Чука салат'));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { name: 'Чука салат' })).toBeVisible();
    expect(within(dialog).getByText('чука,соус ореховый, кунжут белый')).toBeVisible();
    expect(within(dialog).getByText('170 г')).toBeVisible();
    expect(within(dialog).getByText('250 ₽')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Добавить в корзину' })).toBeVisible();
  });

  it('shows the count and weight for a set', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    await user.click(menuCard('Сет №1'));

    const dialog = screen.getByRole('dialog', { name: 'Сет №1' });
    expect(within(dialog).getByText('300 г')).toBeVisible();
    expect(within(dialog).getByText('18 шт.')).toBeVisible();
    expect(within(dialog).getByText('530 ₽')).toBeVisible();
  });

  it('opens from the keyboard with Enter and Space', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    const card = screen.getByRole('button', { name: 'Краб, 40 г, 130 ₽' });
    card.focus();

    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog', { name: 'Краб' })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.getByRole('dialog', { name: 'Краб' })).toBeVisible();
  });

  it('closes on Escape and returns focus to the card', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    const card = menuCard('Чука салат');
    await user.click(card);
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Закрыть' }),
    ).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });

  it('closes with the close control and returns focus to the card', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    const card = menuCard('Чука салат');
    await user.click(card);

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Закрыть' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });

  it('closes on a backdrop click', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    const card = menuCard('Чука салат');
    await user.click(card);

    await user.click(screen.getByTestId('dialog-backdrop'));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });

  it('keeps focus inside the dialog while it is open', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    await user.click(menuCard('Чука салат'));
    const dialog = screen.getByRole('dialog');
    const close = within(dialog).getByRole('button', { name: 'Закрыть' });

    expect(close).toHaveFocus();

    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Увеличить количество' })).toHaveFocus();

    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Добавить в корзину' })).toHaveFocus();

    await user.tab();
    expect(close).toHaveFocus();

    await user.tab({ shift: true });
    expect(within(dialog).getByRole('button', { name: 'Добавить в корзину' })).toHaveFocus();
  });

  it('keeps cards and the dialog viewable in phone-only mode', async () => {
    const user = userEvent.setup();
    renderApp({ config: presets['phone-only'], route: '/' });

    const card = menuCard('Альбинос');
    expect(card).toBeVisible();

    await user.click(card);
    expect(screen.getByRole('dialog', { name: 'Альбинос' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /корзин/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /добавить/i })).toBeNull();
  });

  it('offers the first phone as a call action in the phone-only dialog', async () => {
    const user = userEvent.setup();
    const phoneOnly = presets['phone-only'];
    const firstPhone = phoneOnly.brand.phones[0];

    if (firstPhone === undefined) {
      throw new Error('The phone-only preset must keep at least one phone.');
    }

    renderApp({ config: phoneOnly, route: '/' });

    await user.click(menuCard('Чука салат'));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    const call = within(dialog).getByRole('link', { name: /Позвонить/ });

    expect(call).toHaveAttribute('href', `tel:${firstPhone.tel}`);
    expect(within(dialog).queryByRole('group', { name: /Количество/ })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: /Добавить/ })).toBeNull();
  });
});

describe('home delivery and pickup', () => {
  it('shows the delivery and pickup conditions from the config', () => {
    renderApp({ config: full, route: '/' });

    const terms = screen.getByRole('region', { name: 'Доставка и самовывоз' });

    expect(within(terms).getByText(/Минимальный заказ — 300 ₽/)).toBeVisible();
    expect(
      within(terms).getByText(/Доставка по городу — 50 ₽, бесплатно от 900 ₽/),
    ).toBeVisible();
    expect(within(terms).getByText(/40–70 минут/)).toBeVisible();
    expect(within(terms).getByText(/Самовывоз без минимального заказа и без надбавки/)).toBeVisible();
  });

  it('shows the same fixed city delivery terms in the phone-only preset', () => {
    renderApp({ config: presets['phone-only'], route: '/' });

    const terms = screen.getByRole('region', { name: 'Доставка и самовывоз' });

    expect(within(terms).getByText(/Доставка по городу — 50 ₽, бесплатно от 900 ₽/)).toBeVisible();
    expect(within(terms).queryByText(/микрорайон|зон/iu)).toBeNull();
  });
});

describe('home reviews preview', () => {
  it('previews the aggregate and the three newest reviews with stars', () => {
    renderApp({ config: full, route: '/' });

    const preview = screen.getByRole('region', { name: 'Отзывы' });
    const aggregate = within(preview).getByTestId('home-reviews-aggregate');

    expect(aggregate).toHaveTextContent(/4,3 из 5\s*·\s*51 отзыв/u);
    expect(within(aggregate).getByRole('img', { name: 'Оценка 4,3 из 5' })).toBeVisible();

    const list = within(preview).getByRole('list', { name: 'Последние отзывы' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);

    for (const review of reviews.slice(0, 3)) {
      const item = within(list).getByText(review.text).closest('li');
      expect(item, `missing preview card for review ${review.id}`).not.toBeNull();

      expect(within(item as HTMLElement).getByText(review.author)).toBeVisible();
      expect(
        within(item as HTMLElement).getByRole('img', { name: `Оценка ${review.rating} из 5` }),
      ).toBeVisible();
    }

    expect(within(preview).getByRole('link', { name: 'Все отзывы' })).toHaveAttribute(
      'href',
      '/reviews',
    );
    expect(within(preview).queryByText(/sakurakam/iu)).toBeNull();
    expect(within(preview).queryByText(/снимок/iu)).toBeNull();
    expect(within(preview).queryByText(/27\.11\.2026/u)).toBeNull();
  });

  it('hides the reviews preview when the reviews flag is off', () => {
    renderApp({ config: reviewsOff(), route: '/' });

    expect(screen.queryByRole('region', { name: 'Отзывы' })).toBeNull();
    expect(
      within(screen.getByRole('main')).queryByRole('link', { name: 'Все отзывы' }),
    ).toBeNull();
    expect(screen.queryByText(reviews[0]?.text ?? '')).toBeNull();
  });
});

describe('home about and contacts', () => {
  it('keeps both blocks off the home page and links to them nowhere', () => {
    renderApp({ config: full, route: '/' });

    expect(screen.queryByRole('region', { name: 'О нас' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Контакты' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Подробнее о нас' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Все контакты' })).toBeNull();
  });
});
