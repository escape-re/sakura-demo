import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { presets } from '../config/site';
import { renderApp } from '../test/render-app';

const full = presets.full;

function headerCartLink(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ });
}

function cardAddButton(name: string): HTMLElement {
  return screen.getByRole('button', { name: `Добавить «${name}» в корзину` });
}

describe('adding to cart from the menu', () => {
  it('adds an item from a card and shows the quantity, minus control and cart line', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    expect(cardAddButton('Чука салат')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Убрать одну «Чука салат» из корзины' }),
    ).toBeNull();
    expect(screen.queryByTestId('cart-badge')).toBeNull();
    expect(screen.queryByText(/^В корзине: /u)).toBeNull();

    await user.click(cardAddButton('Чука салат'));

    expect(headerCartLink()).toHaveAttribute('href', '/cart');
    expect(headerCartLink()).toHaveTextContent('1');
    expect(screen.getByText('В корзине 1 позиция')).toBeInTheDocument();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('1');
    expect(screen.getByText('В корзине: 1')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Убрать одну «Чука салат» из корзины' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Увеличить количество «Чука салат»' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Добавить «Чука салат» в корзину' }),
    ).toBeNull();

    await user.click(
      screen.getByRole('button', { name: 'Увеличить количество «Чука салат»' }),
    );

    expect(headerCartLink()).toHaveTextContent('2');
    expect(screen.getByText('В корзине 2 позиции')).toBeInTheDocument();
    expect(screen.getByText('В корзине: 2')).toBeVisible();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('2');
  });

  it('decrements with the minus control and removes the line at one', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(cardAddButton('Чука салат'));
    await user.click(
      screen.getByRole('button', { name: 'Увеличить количество «Чука салат»' }),
    );
    expect(screen.getByText('В корзине: 2')).toBeVisible();

    await user.click(
      screen.getByRole('button', { name: 'Убрать одну «Чука салат» из корзины' }),
    );

    expect(headerCartLink()).toHaveTextContent('1');
    expect(screen.getByText('В корзине: 1')).toBeVisible();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('1');

    await user.click(
      screen.getByRole('button', { name: 'Убрать одну «Чука салат» из корзины' }),
    );

    expect(headerCartLink()).toHaveTextContent('0');
    expect(screen.queryByTestId('cart-badge')).toBeNull();
    expect(screen.queryByText(/^В корзине: /u)).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Убрать одну «Чука салат» из корзины' }),
    ).toBeNull();
    expect(cardAddButton('Чука салат')).toBeVisible();
  });

  it('adds the chosen quantity from the item dialog', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    const increase = within(dialog).getByRole('button', { name: 'Увеличить количество' });

    await user.click(increase);

    expect(within(dialog).getByText('Итого: 500 ₽')).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: 'Добавить в корзину' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(headerCartLink()).toHaveTextContent('2');
  });

  it('does not let the dialog quantity drop below one', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    expect(within(dialog).getByRole('button', { name: 'Уменьшить количество' })).toBeDisabled();
    expect(within(dialog).getByText('250 ₽')).toBeVisible();
  });
});

describe('phone-only mode', () => {
  it('hides add controls and the cart counter but keeps the call action', () => {
    renderApp({ config: presets['phone-only'], route: '/menu/sushi' });

    expect(screen.queryByRole('button', { name: /^Добавить/u })).toBeNull();

    const header = screen.getByRole('banner');
    expect(within(header).queryByRole('link', { name: /Корзина/ })).toBeNull();
    expect(within(header).getByRole('link', { name: 'Позвонить' })).toHaveAttribute(
      'href',
      `tel:${presets['phone-only'].brand.phones[0]?.tel}`,
    );
  });
});
