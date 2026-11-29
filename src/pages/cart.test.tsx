import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ORDER_ADDITIONS } from '../additions';
import type { CartState } from '../cart/types';
import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { presets } from '../config/site';
import { menuItems } from '../menu';
import { renderApp } from '../test/render-app';

const full = presets.full;

function menuItem(name: string): (typeof menuItems)[number] {
  const item = menuItems.find((candidate) => candidate.name === name);

  if (item === undefined) {
    throw new Error(`Menu item "${name}" is missing from the snapshot.`);
  }

  return item;
}

const chuka = menuItem('Чука салат');
const set1 = menuItem('Сет №1');

function seedCart(cart: CartState): void {
  window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(cart));
}

function seedMenuLines(...lines: readonly [string, number][]): void {
  seedCart({
    menuLines: lines.map(([id, quantity]) => ({ id, quantity })),
    additionLines: [],
  });
}

function headerCartLink(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ });
}

function summary(): HTMLElement {
  return screen.getByRole('region', { name: 'Итог корзины' });
}

describe('empty cart', () => {
  it('shows the empty state with a menu link and hides the additions block', () => {
    renderApp({ config: full, route: '/cart' });

    expect(screen.getByRole('heading', { level: 1, name: 'Корзина' })).toBeVisible();
    expect(screen.getByText('В корзине пока пусто.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Перейти в меню' })).toHaveAttribute('href', '/#menu');
    expect(screen.queryByRole('list', { name: 'Позиции в корзине' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Дополнения к заказу' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Итог корзины' })).toBeNull();
  });
});

describe('cart lines', () => {
  it('shows the name, unit price, quantity and line total', () => {
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/cart' });

    const list = screen.getByRole('list', { name: 'Позиции в корзине' });

    expect(within(list).getByText('Чука салат')).toBeVisible();
    expect(within(list).getByText('250 ₽ за штуку')).toBeVisible();
    expect(within(list).getByText('500 ₽')).toBeVisible();
    expect(within(list).getByRole('button', { name: 'Увеличить количество «Чука салат»' })).toBeVisible();
    expect(within(list).getByRole('button', { name: 'Уменьшить количество «Чука салат»' })).toBeVisible();
  });

  it('changes the quantity, updates the subtotal and removes the line', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/cart' });

    const list = screen.getByRole('list', { name: 'Позиции в корзине' });

    await user.click(screen.getByRole('button', { name: 'Увеличить количество «Чука салат»' }));

    expect(within(list).getByText('500 ₽')).toBeVisible();
    expect(within(summary()).getByText('500 ₽')).toBeVisible();
    expect(headerCartLink()).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: 'Удалить «Чука салат»' }));

    expect(screen.getByText('В корзине пока пусто.')).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Позиции в корзине' })).toBeNull();
  });
});

describe('cart summary', () => {
  it('labels the subtotal row "Сумма заказа" and never "Подытог"', () => {
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/cart' });

    expect(within(summary()).getByText('Сумма заказа')).toBeVisible();
    expect(within(summary()).queryByText('Подытог')).toBeNull();
  });
});

describe('order additions', () => {
  it('lists all six additions with their prices', () => {
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/cart' });

    const additions = screen.getByRole('region', { name: 'Дополнения к заказу' });

    for (const addition of ORDER_ADDITIONS) {
      expect(within(additions).getByText(addition.name)).toBeVisible();
    }
    expect(within(additions).getAllByText('50 ₽')).toHaveLength(3);
    expect(within(additions).getByText('30 ₽')).toBeVisible();
    expect(within(additions).getByText('20 ₽')).toBeVisible();
    expect(within(additions).getByText('10 ₽')).toBeVisible();
  });

  it('adds an addition to the subtotal but not to the header counter', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/cart' });

    const additions = screen.getByRole('region', { name: 'Дополнения к заказу' });

    await user.click(within(additions).getByRole('button', { name: 'Добавить «Соус сырный»' }));

    expect(headerCartLink()).toHaveTextContent('1');
    expect(within(summary()).getByText('300 ₽')).toBeVisible();
    expect(screen.getByText('Минимальный заказ для доставки набран.')).toBeVisible();

    await user.click(
      within(additions).getByRole('button', { name: 'Увеличить количество «Соус сырный»' }),
    );

    expect(within(summary()).getByText('350 ₽')).toBeVisible();

    await user.click(
      within(additions).getByRole('button', { name: 'Уменьшить количество «Соус сырный»' }),
    );
    await user.click(
      within(additions).getByRole('button', { name: 'Уменьшить количество «Соус сырный»' }),
    );

    expect(within(additions).getByRole('button', { name: 'Добавить «Соус сырный»' })).toBeVisible();
    expect(within(summary()).getByText('250 ₽')).toBeVisible();
  });
});

describe('money progress', () => {
  it('shows how much is missing to the minimum order and free delivery', () => {
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/cart' });

    expect(
      screen.getByText('Для доставки не хватает 50 ₽ до минимального заказа.'),
    ).toBeVisible();
    expect(
      screen.getByText('Для доставки не хватает 650 ₽ до бесплатной доставки.'),
    ).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Минимальный заказ' })).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Бесплатная доставка' })).toBeVisible();
  });

  it('marks both thresholds as reached from 900 ₽', () => {
    seedMenuLines([set1.id, 2]);
    renderApp({ config: full, route: '/cart' });

    expect(screen.getByText('Минимальный заказ для доставки набран.')).toBeVisible();
    expect(screen.getByText('Для доставки бесплатно.')).toBeVisible();
    expect(within(summary()).getByText('1 060 ₽')).toBeVisible();
  });

  it('always shows the free-delivery progress and no zone wording', () => {
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/cart' });

    expect(screen.getByRole('progressbar', { name: 'Бесплатная доставка' })).toBeVisible();
    expect(screen.getByText('Для доставки не хватает 650 ₽ до бесплатной доставки.')).toBeVisible();
    expect(within(summary()).queryByText(/зон/iu)).toBeNull();
  });
});

describe('cart persistence', () => {
  it('restores the cart after a remount', async () => {
    const user = userEvent.setup();
    const first = renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Добавить «Чука салат» в корзину' }));
    first.unmount();

    renderApp({ config: full, route: '/cart' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Корзина' })).toBeVisible();
    const list = screen.getByRole('list', { name: 'Позиции в корзине' });
    expect(within(list).getByText('Чука салат')).toBeVisible();
    expect(headerCartLink()).toHaveTextContent('1');
  });

  it('keeps working in memory when localStorage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage is blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage is blocked');
    });

    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Добавить «Чука салат» в корзину' }));
    expect(headerCartLink()).toHaveTextContent('1');

    await user.click(headerCartLink());

    expect(await screen.findByText('Чука салат')).toBeVisible();
    expect(within(summary()).getByText('250 ₽')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Не удалось отобразить страницу' })).toBeNull();
  });

  it('survives corrupted stored data and unknown ids', () => {
    window.localStorage.setItem(CART_STORAGE_KEY, '{broken');
    renderApp({ config: full, route: '/cart' });

    expect(screen.getByText('В корзине пока пусто.')).toBeVisible();
  });

  it('drops unknown stored ids without crashing', () => {
    seedCart({
      menuLines: [{ id: 'item-from-an-old-menu', quantity: 2 }],
      additionLines: [{ id: 'retired-addon', quantity: 1 }],
    });
    renderApp({ config: full, route: '/cart' });

    expect(screen.getByText('В корзине пока пусто.')).toBeVisible();
    expect(headerCartLink()).toHaveTextContent('0');
  });
});
