import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { presets } from '../config/site';
import { menuItems } from '../menu';
import { appendDemoOrder } from '../orders/order';
import { ORDERS_STORAGE_KEY, serializeOrders } from '../orders/storage';
import type { DemoOrder, NewOrderInput, OrdersState } from '../orders/types';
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

function seedOrder(patch: Partial<NewOrderInput> = {}): DemoOrder {
  const { order, state } = appendDemoOrder(
    { orders: [], lastNumber: 1041 },
    {
      lines: [{ id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 2 }],
      subtotal: 500,
      deliveryCost: 50,
      total: 550,
      fulfillment: 'delivery',
      address: 'ул. Ленина, 1',
      contacts: { name: 'Анна', phone: '+79064032868' },
      comment: 'Позвонить заранее',
      paymentMethod: 'cash',
      paymentStatus: 'pending',
      createdAt: new Date('2026-11-27T19:11:00.000Z'),
      ...patch,
    },
  );

  window.localStorage.setItem(ORDERS_STORAGE_KEY, serializeOrders(state));

  return order;
}

function seedMenuLine(itemId: string, quantity: number): void {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    serializeCart({ menuLines: [{ id: itemId, quantity }], additionLines: [] }),
  );
}

async function fillPickupCheckout(user: UserEvent): Promise<void> {
  await user.type(screen.getByLabelText('Имя'), 'Анна');
  await user.type(screen.getByLabelText('Телефон'), '+7 906 403-28-68');
  await user.click(screen.getByRole('radio', { name: 'Самовывоз' }));
  await user.click(screen.getByRole('checkbox', { name: /политик/i }));
  await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));
}

describe('demo order screen', () => {
  it('shows the number, date, status, composition, totals, delivery details and contacts', () => {
    seedOrder();
    renderApp({ config: full, route: '/order/D-1042' });

    expect(screen.getByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    expect(screen.getByText('Оформлен 27.11.2026, 22:11')).toBeVisible();
    expect(screen.getByText('Статус: Новый')).toBeVisible();

    const lines = screen.getByRole('list', { name: 'Состав заказа' });
    expect(within(lines).getByText('Чука салат')).toBeVisible();
    expect(within(lines).getByText('2 × 250 ₽')).toBeVisible();

    const totals = screen.getByRole('region', { name: 'Итог заказа' });
    expect(within(totals).getByText('Сумма заказа')).toBeVisible();
    expect(within(totals).queryByText('Подытог')).toBeNull();
    expect(within(totals).getByText('Итого')).toBeVisible();
    expect(within(totals).getByText('500 ₽')).toBeVisible();
    expect(within(totals).getByText('50 ₽')).toBeVisible();
    expect(within(totals).getByText('550 ₽')).toBeVisible();

    const main = screen.getByRole('main');
    expect(within(main).getByText(/Доставка по адресу: ул\. Ленина, 1/)).toBeVisible();
    expect(within(main).queryByText(/Зона доставки/)).toBeNull();
    expect(within(main).getByText('Анна')).toBeVisible();
    expect(within(main).getByRole('link', { name: '+7 906 403-28-68' })).toHaveAttribute(
      'href',
      'tel:+79064032868',
    );
    expect(within(main).getByText('Телефон:')).toBeVisible();
    expect(within(main).getByText('Оплата наличными')).toBeVisible();
    expect(within(main).getByText('ожидает оплаты')).toBeVisible();
    expect(within(main).getByText('Позвонить заранее')).toBeVisible();
    expect(within(main).getByText(/не отправлен на кухню/)).toBeVisible();
    expect(within(main).getByText(/Telegram или CRM/)).toBeVisible();
  });

  it('shows the kitchen address for a pickup order instead of a delivery address', () => {
    seedOrder({
      fulfillment: 'pickup',
      address: null,
      deliveryCost: 0,
      total: 500,
    });
    renderApp({ config: full, route: '/order/D-1042' });

    const main = screen.getByRole('main');
    expect(within(main).getByText(/Самовывоз/)).toBeVisible();
    expect(within(main).getByText(/Самовывоз/)).toHaveTextContent(full.brand.address);
    expect(within(main).queryByText(/Доставка по адресу/)).toBeNull();
  });

  it('reads a legacy order with a stored zone without showing the zone row', () => {
    const order = seedOrder();
    const legacy: OrdersState = {
      orders: [{ ...order, zone: { id: 'center', label: 'Центр', surcharge: 50 } }],
      lastNumber: 1042,
    };
    window.localStorage.setItem(ORDERS_STORAGE_KEY, serializeOrders(legacy));

    renderApp({ config: full, route: '/order/D-1042' });

    const main = screen.getByRole('main');
    expect(within(main).getByText(/Доставка по адресу: ул\. Ленина, 1/)).toBeVisible();
    expect(within(main).queryByText(/Зона доставки/)).toBeNull();
  });

  it('shows a human state with ways back for an unknown order number', () => {
    seedOrder();
    renderApp({ config: full, route: '/order/D-9999' });

    expect(screen.getByRole('heading', { level: 1, name: 'Демо-заказ не найден' })).toBeVisible();
    expect(screen.getByText(/D-9999/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'В меню' })).toHaveAttribute('href', '/menu');
    expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
    expect(screen.queryByText('Страница не найдена')).toBeNull();
  });

  it('survives a reload', () => {
    seedOrder();
    const first = renderApp({ config: full, route: '/order/D-1042' });

    expect(screen.getByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    first.unmount();

    renderApp({ config: full, route: '/order/D-1042' });

    expect(screen.getByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    expect(screen.getByText('Чука салат')).toBeVisible();
    expect(screen.getByText('Статус: Новый')).toBeVisible();
  });
});

describe('demo order snapshot', () => {
  it('keeps its lines when the cart changes after checkout', async () => {
    const user = userEvent.setup();
    seedMenuLine(chuka.id, 1);
    const first = renderApp({ config: full, route: '/checkout' });

    await fillPickupCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    first.unmount();

    // The cart now holds something else; the placed order keeps its snapshot.
    seedMenuLine(set1.id, 2);
    renderApp({ config: full, route: '/order/D-1042' });

    const lines = screen.getByRole('list', { name: 'Состав заказа' });
    expect(within(lines).getByText('Чука салат')).toBeVisible();
    expect(within(lines).queryByText('Сет №1')).toBeNull();

    const totals = screen.getByRole('region', { name: 'Итог заказа' });
    expect(within(totals).getAllByText('250 ₽').length).toBeGreaterThan(0);
  });
});
