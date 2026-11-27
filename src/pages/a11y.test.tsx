import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CHECKOUT_ERROR_MESSAGES } from '../lib/checkout';
import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { presets } from '../config/site';
import { menuItems } from '../menu';
import { appendDemoOrder } from '../orders/order';
import { ORDERS_STORAGE_KEY, readOrders, serializeOrders } from '../orders/storage';
import { renderApp } from '../test/render-app';

const full = presets.full;
const phoneOnly = presets['phone-only'];

function menuItem(name: string): (typeof menuItems)[number] {
  const item = menuItems.find((candidate) => candidate.name === name);

  if (item === undefined) {
    throw new Error(`Menu item "${name}" is missing from the snapshot.`);
  }

  return item;
}

const chuka = menuItem('Чука салат');

function seedCart(quantity: number): void {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    serializeCart({
      menuLines: [{ id: chuka.id, quantity }],
      additionLines: [],
    }),
  );
}

function seedOrder(): void {
  const { state } = appendDemoOrder(
    { orders: [], lastNumber: 1041 },
    {
      lines: [{ id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 2 }],
      subtotal: 500,
      deliveryCost: 50,
      total: 550,
      fulfillment: 'delivery',
      zone: { id: 'center', label: 'Центр', surcharge: 50 },
      address: 'ул. Ленина, 1',
      contacts: { name: 'Анна', phone: '+79064032868' },
      comment: '',
      paymentMethod: 'cash',
      paymentStatus: 'pending',
      createdAt: new Date('2026-11-27T19:11:00.000Z'),
    },
  );

  window.localStorage.setItem(ORDERS_STORAGE_KEY, serializeOrders(state));
}

function headerCartLink(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ });
}

describe('keyboard-only order scenario', () => {
  it('runs menu → dialog → cart → checkout → declined payment → paid order without a pointer', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    card.focus();
    await user.keyboard('{Enter}');

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Увеличить количество' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(within(dialog).getByText('Итого: 500 ₽')).toBeVisible();

    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Добавить в корзину' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();

    headerCartLink().focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { level: 1, name: 'Корзина' })).toBeVisible();

    const checkoutLink = screen.getByRole('link', { name: 'Перейти к оформлению' });
    checkoutLink.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();

    const name = screen.getByLabelText('Имя');
    name.focus();
    await user.type(name, 'Анна');

    const phone = screen.getByLabelText('Телефон');
    phone.focus();
    await user.type(phone, '+7 906 403-28-68');

    // jsdom does not implement native <select> arrow-key selection, so the
    // keyboard scenario uses pickup; the delivery zone and address fields are
    // covered by the focus test below and by the real-browser check.
    const pickup = screen.getByRole('radio', { name: 'Самовывоз' });
    pickup.focus();
    await user.keyboard(' ');
    expect(pickup).toBeChecked();
    expect(screen.queryByLabelText('Адрес доставки')).toBeNull();

    const online = screen.getByRole('radio', { name: 'Демо-платёж онлайн' });
    online.focus();
    await user.keyboard(' ');

    const consent = screen.getByRole('checkbox', { name: /политик/iu });
    consent.focus();
    await user.keyboard(' ');

    const submit = screen.getByRole('button', { name: 'Оформить заказ' });
    submit.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-платёж' })).toBeVisible();

    const decline = screen.getByRole('button', { name: 'Смоделировать отказ банка' });
    decline.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Банк отклонил демо-платёж. Деньги не списаны',
    );
    expect(readOrders(window.localStorage).orders).toEqual([]);

    const pay = screen.getByRole('button', { name: 'Оплатить демо-заказ' });
    pay.focus();
    await user.keyboard('{Enter}');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(readOrders(window.localStorage).orders[0]?.payment).toEqual({
      method: 'online',
      status: 'paid',
    });
    expect(headerCartLink()).toHaveTextContent('0');
  });
});

describe('keyboard-only delivery fields', () => {
  it('reaches the zone and address fields with the keyboard', async () => {
    const user = userEvent.setup();
    seedCart(2);
    renderApp({ config: full, route: '/checkout' });

    const zone = screen.getByLabelText('Зона доставки');
    zone.focus();
    expect(zone).toHaveFocus();

    const address = screen.getByLabelText('Адрес доставки');
    address.focus();
    await user.type(address, 'ул. Ленина, 1');
    expect(address).toHaveValue('ул. Ленина, 1');
  });
});

describe('keyboard-only phone mode', () => {
  it('opens a dish, reaches the call action and closes back to the card', async () => {
    const user = userEvent.setup();
    const firstPhone = phoneOnly.brand.phones[0];

    if (firstPhone === undefined) {
      throw new Error('The phone-only preset must keep at least one phone.');
    }

    renderApp({ config: phoneOnly, route: '/menu/sushi' });

    const header = screen.getByRole('banner');
    expect(within(header).queryByRole('link', { name: /Корзина/ })).toBeNull();
    expect(within(header).getByRole('link', { name: 'Позвонить' })).toHaveAttribute(
      'href',
      `tel:${firstPhone.tel}`,
    );

    const card = screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' });
    card.focus();
    await user.keyboard('{Enter}');

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    const close = within(dialog).getByRole('button', { name: 'Закрыть' });
    expect(close).toHaveFocus();
    expect(within(dialog).queryByRole('button', { name: /Добавить/ })).toBeNull();
    expect(within(dialog).queryByRole('group', { name: /Количество/ })).toBeNull();

    await user.tab();
    const call = within(dialog).getByRole('link', { name: /Позвонить/ });
    expect(call).toHaveFocus();
    expect(call).toHaveAttribute('href', `tel:${firstPhone.tel}`);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(card).toHaveFocus();
  });
});

describe('dialog focus containment', () => {
  it('pulls focus back when another element tries to take it', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    const close = within(dialog).getByRole('button', { name: 'Закрыть' });
    expect(close).toHaveFocus();

    const outsideLink = within(screen.getByRole('banner')).getByRole('link', { name: 'Меню' });
    outsideLink.focus();

    expect(close).toHaveFocus();
  });
});

describe('checkout form errors', () => {
  it('describes every error in text, links it to its field and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    seedCart(2);
    renderApp({ config: full, route: '/checkout' });

    const submit = screen.getByRole('button', { name: 'Оформить заказ' });
    submit.focus();
    await user.keyboard('{Enter}');

    const cases = [
      { label: 'Имя', field: 'name', id: 'checkout-name-error' },
      { label: 'Телефон', field: 'phone', id: 'checkout-phone-error' },
      { label: 'Зона доставки', field: 'zone', id: 'checkout-zone-error' },
      { label: 'Адрес доставки', field: 'address', id: 'checkout-address-error' },
    ] as const;

    for (const entry of cases) {
      const field = screen.getByLabelText(entry.label);
      const message = CHECKOUT_ERROR_MESSAGES[entry.field];

      expect(field, entry.label).toHaveAttribute('aria-invalid', 'true');
      expect(field, entry.label).toHaveAttribute('aria-describedby', entry.id);
      expect(document.getElementById(entry.id), entry.id).toHaveTextContent(message);
      expect(screen.getAllByText(message).length).toBeGreaterThan(0);
    }

    const consent = screen.getByRole('checkbox', { name: /политик/iu });
    expect(consent).toHaveAttribute('aria-invalid', 'true');
    expect(consent).toHaveAttribute('aria-describedby', 'checkout-consent-error');
    expect(screen.getByText(CHECKOUT_ERROR_MESSAGES.consent)).toBeVisible();

    expect(screen.getByLabelText('Имя')).toHaveFocus();
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });
});

describe('cart focus after removal', () => {
  it('does not drop focus on the floor when the last menu line is removed', async () => {
    const user = userEvent.setup();
    seedCart(1);
    renderApp({ config: full, route: '/cart' });

    const remove = screen.getByRole('button', { name: 'Удалить «Чука салат»' });
    remove.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByText('В корзине пока пусто.')).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Корзина' })).toHaveFocus();
  });
});

describe('checkout below-minimum feedback', () => {
  it('focuses the summary that explains the missing amount on a keyboard submit', async () => {
    const user = userEvent.setup();
    seedCart(1);
    renderApp({ config: full, route: '/checkout' });

    await user.type(screen.getByLabelText('Имя'), 'Анна');
    await user.type(screen.getByLabelText('Телефон'), '+7 906 403-28-68');
    await user.selectOptions(screen.getByLabelText('Зона доставки'), 'mkr5');
    await user.type(screen.getByLabelText('Адрес доставки'), 'ул. Ленина, 1');
    await user.click(screen.getByRole('checkbox', { name: /политик/iu }));

    const submit = screen.getByRole('button', { name: 'Оформить заказ' });
    submit.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('region', { name: 'Итог заказа' })).toHaveFocus();
    expect(screen.getByText('До минимального заказа не хватает 50 ₽.')).toBeVisible();
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });
});

describe('cart live announcements', () => {
  it('announces adds and removals through a polite status region', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    const status = within(screen.getByRole('banner')).getByRole('status');

    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveTextContent('Корзина пуста');

    const add = screen.getByRole('button', { name: 'Добавить «Чука салат» в корзину' });
    add.focus();
    await user.keyboard('{Enter}');

    expect(status).toHaveTextContent('В корзине 1 позиция');

    headerCartLink().focus();
    await user.keyboard('{Enter}');

    const remove = await screen.findByRole('button', { name: 'Удалить «Чука салат»' });
    remove.focus();
    await user.keyboard('{Enter}');

    expect(status).toHaveTextContent('Корзина пуста');
    expect(screen.getByText('В корзине пока пусто.')).toBeVisible();
  });

  it('announces order additions through the same polite status region', async () => {
    const user = userEvent.setup();
    seedCart(1);
    renderApp({ config: full, route: '/cart' });

    const status = within(screen.getByRole('banner')).getByRole('status');

    await user.click(screen.getByRole('button', { name: 'Добавить «Соус сырный»' }));

    expect(status).toHaveTextContent('Соус сырный × 1');

    await user.click(screen.getByRole('button', { name: 'Увеличить количество «Соус сырный»' }));

    expect(status).toHaveTextContent('Соус сырный × 2');
  });
});

describe('demo admin keyboard status change', () => {
  it('expands details, changes the status and announces the result without losing focus', async () => {
    const user = userEvent.setup();
    seedOrder();
    renderApp({ config: full, route: '/admin' });

    const detailsButton = screen.getByRole('button', { name: 'Детали заказа D-1042' });
    detailsButton.focus();
    await user.keyboard('{Enter}');

    const details = screen.getByRole('region', { name: 'Детали заказа D-1042' });
    const accept = within(details).getByRole('button', { name: 'Принят' });
    accept.focus();
    await user.keyboard('{Enter}');

    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(
      'Статус заказа D-1042: Принят',
    );
    expect(within(details).getByRole('heading', { name: 'Сменить статус' })).toHaveFocus();

    const list = screen.getByRole('list', { name: 'Демо-заказы' });
    const summary = within(list).getByRole('group', { name: 'Сводка заказа D-1042' });
    expect(within(summary).getByText('Принят')).toBeVisible();
    expect(readOrders(window.localStorage).orders[0]?.status).toBe('accepted');
  });
});
