import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { presets } from '../config/site';
import { resolveMenuRoute } from '../menu';
import { renderApp } from '../test/render-app';

const full = presets.full;

function itemCards(): HTMLElement[] {
  return screen.getAllByRole('button', { name: /₽/ });
}

describe('menu categories', () => {
  it('redirects /menu to sushi and lists the seven sushi items', async () => {
    renderApp({ config: full, route: '/menu' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Меню' })).toBeVisible();
    expect(screen.getByText('7 позиций')).toBeVisible();
    expect(itemCards()).toHaveLength(7);
    expect(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' })).toBeVisible();
  });

  it('opens the rolls category with all 97 items and the subcategory chips', () => {
    renderApp({ config: full, route: '/menu/rolls' });

    expect(screen.getByText('97 позиций')).toBeVisible();
    expect(itemCards()).toHaveLength(97);

    const chips = screen.getByRole('navigation', { name: 'Подкатегории роллов' });
    const expected = [
      ['klassicheskie', 'Классические'],
      ['slozhnye', 'Сложные'],
      ['zharenye', 'Жареные'],
      ['zapechenye', 'Запечённые'],
    ] as const;

    for (const [id, label] of expected) {
      expect(within(chips).getByRole('link', { name: label })).toHaveAttribute(
        'href',
        `/menu/rolls/${id}`,
      );
    }
  });

  it('filters rolls by subcategory', () => {
    renderApp({ config: full, route: '/menu/rolls/slozhnye' });

    expect(screen.getByText('51 позиция')).toBeVisible();
    expect(itemCards()).toHaveLength(51);
    expect(screen.getByRole('button', { name: 'Бора бора, 225 г, 380 ₽' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Альбинос, 145 г, 280 ₽' })).toBeNull();
  });

  it('opens the sets category without subcategory chips', () => {
    renderApp({ config: full, route: '/menu/sets' });

    expect(screen.getByText('39 позиций')).toBeVisible();
    expect(itemCards()).toHaveLength(39);
    expect(screen.queryByRole('navigation', { name: 'Подкатегории роллов' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Сет №1, 300 г, 18 шт., 530 ₽' })).toBeVisible();
  });

  it('links the category tabs and marks the current one', () => {
    renderApp({ config: full, route: '/menu/rolls/klassicheskie' });

    const tabs = screen.getByRole('navigation', { name: 'Категории меню' });
    expect(within(tabs).getByRole('link', { name: 'Суши' })).toHaveAttribute('href', '/menu/sushi');
    expect(within(tabs).getByRole('link', { name: 'Роллы' })).toHaveAttribute('href', '/menu/rolls');
    expect(within(tabs).getByRole('link', { name: 'Сеты' })).toHaveAttribute('href', '/menu/sets');

    expect(within(tabs).getByRole('link', { name: 'Роллы' })).toHaveAttribute('aria-current', 'page');
    expect(within(tabs).getByRole('link', { name: 'Суши' })).not.toHaveAttribute('aria-current');
  });

  it.each([
    '/menu/unknown',
    '/menu/sushi/klassicheskie',
    '/menu/sets/zharenye',
    '/menu/rolls/unknown',
  ])('returns 404 for an unknown menu combination at %s', (route) => {
    renderApp({ config: full, route });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Категории меню' })).toBeNull();
  });

  it('sets a meaningful document title on menu routes', () => {
    renderApp({ config: full, route: '/menu/sets' });

    expect(document.title).toBe(`${full.brand.name} — Меню`);
  });

  it('reaches all 143 items across categories and subcategories', () => {
    const leafViews = [
      { route: '/menu/sushi', category: 'sushi', subcategory: undefined },
      { route: '/menu/rolls/klassicheskie', category: 'rolls', subcategory: 'klassicheskie' },
      { route: '/menu/rolls/slozhnye', category: 'rolls', subcategory: 'slozhnye' },
      { route: '/menu/rolls/zharenye', category: 'rolls', subcategory: 'zharenye' },
      { route: '/menu/rolls/zapechenye', category: 'rolls', subcategory: 'zapechenye' },
      { route: '/menu/sets', category: 'sets', subcategory: undefined },
    ] as const;

    let total = 0;
    for (const view of leafViews) {
      const expected = resolveMenuRoute(view.category, view.subcategory)?.items.length;
      const { unmount } = renderApp({ config: full, route: view.route });

      expect(itemCards()).toHaveLength(expected ?? -1);
      total += expected ?? 0;
      unmount();
    }

    expect(total).toBe(143);
  });
});

describe('menu cards', () => {
  it('names the card by its visible text and keeps the thumbnail decorative', () => {
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });

    expect(card).toHaveAccessibleName('Чука салат, 170 г, 250 ₽');
    expect(card.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('shows the name, weight and price', () => {
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    expect(within(card).getByText('Чука салат')).toBeVisible();
    expect(within(card).getByText('170 г')).toBeVisible();
    expect(within(card).getByText('250 ₽')).toBeVisible();
  });

  it('shows the count when an item has no weight', () => {
    renderApp({ config: full, route: '/menu/rolls/zharenye' });

    const card = screen.getByRole('button', { name: 'Креветки в темпуре, 6 шт., 450 ₽' });
    expect(within(card).getByText('6 шт.')).toBeVisible();
    expect(within(card).queryByText(/^\d+ г$/)).toBeNull();
  });

  it('shows weight and count for sets', () => {
    renderApp({ config: full, route: '/menu/sets' });

    const card = screen.getByRole('button', { name: 'Сет №1, 300 г, 18 шт., 530 ₽' });
    expect(within(card).getByText(/300 г/)).toBeVisible();
    expect(within(card).getByText(/18 шт\./)).toBeVisible();
    expect(within(card).getByText('530 ₽')).toBeVisible();
  });

  it('renders a branded placeholder instead of an empty grey box', () => {
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Спайси, 40 г, 140 ₽' });
    expect(within(card).queryByRole('img')).toBeNull();
    expect(within(card).getByText('Спайси')).toBeVisible();
    expect(card).toHaveAccessibleName('Спайси, 40 г, 140 ₽');
  });
});

describe('menu item dialog', () => {
  it('opens from a card and shows the composition, weight and price', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    await user.click(card);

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
    renderApp({ config: full, route: '/menu/sets' });

    await user.click(screen.getByRole('button', { name: 'Сет №1, 300 г, 18 шт., 530 ₽' }));

    const dialog = screen.getByRole('dialog', { name: 'Сет №1' });
    expect(within(dialog).getByText('300 г')).toBeVisible();
    expect(within(dialog).getByText('18 шт.')).toBeVisible();
    expect(within(dialog).getByText('530 ₽')).toBeVisible();
  });

  it('opens from the keyboard with Enter and Space', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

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
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    await user.click(card);
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Закрыть' })).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });

  it('closes with the close control and returns focus to the card', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    await user.click(card);

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Закрыть' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });

  it('closes on a backdrop click', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    await user.click(card);

    await user.click(screen.getByTestId('dialog-backdrop'));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });

  it('keeps focus inside the dialog while it is open', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));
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
    renderApp({ config: presets['phone-only'], route: '/menu/rolls/klassicheskie' });

    const card = screen.getByRole('button', { name: 'Альбинос, 145 г, 280 ₽' });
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

    renderApp({ config: phoneOnly, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    const call = within(dialog).getByRole('link', { name: /Позвонить/ });

    expect(call).toHaveAttribute('href', `tel:${firstPhone.tel}`);
    expect(within(dialog).queryByRole('group', { name: /Количество/ })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: /Добавить/ })).toBeNull();
  });
});
