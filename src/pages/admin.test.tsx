import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { type SiteConfig, presets } from '../config/site';
import type { FulfillmentMethod } from '../lib/checkout';
import type { OrderStatus } from '../lib/order-status';
import { menuItems } from '../menu';
import { appendDemoOrder, changeOrderStatus } from '../orders/order';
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

function newOrderInput(patch: Partial<NewOrderInput> = {}): NewOrderInput {
  return {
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
  };
}

/** Steps a fresh order along the lifecycle so the admin sees every status. */
function statusPath(status: OrderStatus, fulfillment: FulfillmentMethod): readonly OrderStatus[] {
  if (status === 'new') {
    return ['new'];
  }
  if (status === 'cancelled') {
    return ['new', 'cancelled'];
  }

  const path: readonly OrderStatus[] = [
    'new',
    'accepted',
    'cooking',
    fulfillment === 'pickup' ? 'ready' : 'delivering',
    'done',
  ];

  return path.slice(0, path.indexOf(status) + 1);
}

interface SeedOrderSpec {
  readonly patch?: Partial<NewOrderInput>;
  readonly status?: OrderStatus;
}

function seedOrders(specs: readonly SeedOrderSpec[]): readonly DemoOrder[] {
  let state: OrdersState = { orders: [], lastNumber: 1041 };

  for (const spec of specs) {
    const appended = appendDemoOrder(state, newOrderInput(spec.patch));
    const status = spec.status ?? 'new';
    const fulfillment = appended.order.fulfillment;
    let current = appended.state;
    let step = 0;

    for (const next of statusPath(status, fulfillment).slice(1)) {
      step += 1;
      current =
        changeOrderStatus(
          current,
          appended.order.number,
          next,
          new Date(`2026-11-27T19:${String(10 + step).padStart(2, '0')}:00.000Z`),
        ) ?? current;
    }

    state = current;
  }

  window.localStorage.setItem(ORDERS_STORAGE_KEY, serializeOrders(state));

  return state.orders;
}

describe('demo admin', () => {
  it('is open without sign-in and always says it is a demo with no auth', () => {
    renderApp({ config: full, route: '/admin' });

    expect(screen.getByRole('heading', { level: 1, name: 'Демо-админка' })).toBeVisible();

    const notice = screen.getByRole('note', { name: 'Пометка о демо-админке' });

    expect(notice).toBeVisible();
    expect(notice).toHaveTextContent(/демо-админка/i);
    expect(notice).toHaveTextContent(/без авторизации/i);
    expect(notice).toHaveTextContent(/в рабочей версии/i);
    expect(notice).toHaveTextContent(/вход/i);
    expect(screen.queryByLabelText(/пароль/i)).toBeNull();
  });

  it('explains the empty state and links to the menu', () => {
    renderApp({ config: full, route: '/admin' });

    expect(screen.getByText('Демо-заказов пока нет. Оформите заказ в демо.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'В меню' })).toHaveAttribute('href', '/menu');
  });

  it('lists orders newest first with number, date, customer, total, fulfillment and status', () => {
    seedOrders([
      { patch: { createdAt: new Date('2026-11-27T09:00:00.000Z') } },
      {
        patch: {
          createdAt: new Date('2026-11-27T10:00:00.000Z'),
          fulfillment: 'pickup',
          address: null,
          deliveryCost: 0,
          total: 500,
          contacts: { name: 'Борис', phone: '+79377358585' },
        },
      },
    ]);
    renderApp({ config: full, route: '/admin' });

    const list = screen.getByRole('list', { name: 'Демо-заказы' });
    const items = within(list).getAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByRole('heading', { level: 3, name: 'D-1043' })).toBeVisible();
    expect(within(items[1]!).getByRole('heading', { level: 3, name: 'D-1042' })).toBeVisible();

    expect(within(items[0]!).getByText('27.11.2026, 13:00')).toBeVisible();
    expect(within(items[0]!).getByText('Борис')).toBeVisible();
    expect(within(items[0]!).getByText('500 ₽')).toBeVisible();
    expect(within(items[0]!).getByText('Самовывоз')).toBeVisible();
    expect(within(items[0]!).getByText('Новый')).toBeVisible();

    expect(within(items[1]!).getByText('Анна')).toBeVisible();
    expect(within(items[1]!).getByText('550 ₽')).toBeVisible();
    expect(within(items[1]!).getByText('Доставка')).toBeVisible();
  });

  it('counts orders by status and filters the list', async () => {
    const user = userEvent.setup();
    seedOrders([
      { patch: { createdAt: new Date('2026-11-27T09:00:00.000Z') } },
      {
        patch: { createdAt: new Date('2026-11-27T10:00:00.000Z') },
        status: 'accepted',
      },
      {
        patch: { createdAt: new Date('2026-11-27T11:00:00.000Z') },
        status: 'cancelled',
      },
    ]);
    renderApp({ config: full, route: '/admin' });

    const filters = screen.getByRole('group', { name: 'Фильтр по статусам' });

    expect(within(filters).getByRole('button', { name: 'Все: 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(filters).getByRole('button', { name: 'Новый: 1' })).toBeVisible();
    expect(within(filters).getByRole('button', { name: 'Принят: 1' })).toBeVisible();
    expect(within(filters).getByRole('button', { name: 'Отменён: 1' })).toBeVisible();
    expect(within(filters).getByRole('button', { name: 'Готовится: 0' })).toBeVisible();

    await user.click(within(filters).getByRole('button', { name: 'Принят: 1' }));

    const list = screen.getByRole('list', { name: 'Демо-заказы' });

    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(within(list).getByRole('heading', { level: 3, name: 'D-1043' })).toBeVisible();
    expect(within(filters).getByRole('button', { name: 'Принят: 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(filters).getByRole('button', { name: 'Все: 3' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

const allowedActionMatrix: readonly {
  readonly status: OrderStatus;
  readonly fulfillment: FulfillmentMethod;
  readonly expected: readonly string[];
}[] = [
  { status: 'new', fulfillment: 'delivery', expected: ['Принят', 'Отменён'] },
  { status: 'accepted', fulfillment: 'delivery', expected: ['Готовится', 'Отменён'] },
  { status: 'cooking', fulfillment: 'delivery', expected: ['В доставке', 'Отменён'] },
  { status: 'delivering', fulfillment: 'delivery', expected: ['Завершён'] },
  { status: 'done', fulfillment: 'delivery', expected: [] },
  { status: 'cancelled', fulfillment: 'delivery', expected: [] },
  { status: 'cooking', fulfillment: 'pickup', expected: ['Готов к выдаче', 'Отменён'] },
  { status: 'ready', fulfillment: 'pickup', expected: ['Завершён'] },
  { status: 'done', fulfillment: 'pickup', expected: [] },
];

function pickupPatch(): Partial<NewOrderInput> {
  return { fulfillment: 'pickup', address: null, deliveryCost: 0, total: 500 };
}

async function openDetails(
  user: ReturnType<typeof userEvent.setup>,
  number: string,
): Promise<HTMLElement> {
  await user.click(screen.getByRole('button', { name: `Детали заказа ${number}` }));

  return screen.getByRole('region', { name: `Детали заказа ${number}` });
}

describe('demo admin order details', () => {
  it('expands an order to show composition, contacts, delivery address, comment, payment and history', async () => {
    const user = userEvent.setup();
    seedOrders([
      {
        patch: {
          paymentMethod: 'online',
          paymentStatus: 'paid',
          createdAt: new Date('2026-11-27T19:11:00.000Z'),
        },
      },
    ]);
    renderApp({ config: full, route: '/admin' });

    const details = await openDetails(user, 'D-1042');

    const lines = within(details).getByRole('list', { name: 'Состав заказа' });
    expect(within(lines).getByText('Чука салат')).toBeVisible();
    expect(within(lines).getByText('2 × 250 ₽')).toBeVisible();
    expect(within(lines).getByText('500 ₽')).toBeVisible();
    expect(within(details).getByText('Сумма заказа')).toBeVisible();
    expect(within(details).queryByText('Подытог')).toBeNull();
    expect(within(details).getByText('Итого')).toBeVisible();

    expect(within(details).getByText('Анна')).toBeVisible();
    expect(within(details).getByRole('link', { name: '+7 906 403-28-68' })).toHaveAttribute(
      'href',
      'tel:+79064032868',
    );
    expect(within(details).getByText(/Доставка по адресу: ул\. Ленина, 1/)).toBeVisible();
    expect(within(details).queryByText(/Зона доставки/)).toBeNull();
    expect(within(details).getByText('Позвонить заранее')).toBeVisible();
    expect(within(details).getByText('Демо-платёж онлайн')).toBeVisible();
    expect(within(details).getByText('оплачен')).toBeVisible();

    const history = within(details).getByRole('list', { name: 'История статусов' });
    expect(within(history).getAllByRole('listitem')).toHaveLength(1);
    expect(within(history).getByText('Новый')).toBeVisible();
    expect(within(history).getByText('27.11.2026, 22:11')).toBeVisible();
  });

  it('labels cash payment in the order details', async () => {
    const user = userEvent.setup();
    seedOrders([{}]);
    renderApp({ config: full, route: '/admin' });

    const details = await openDetails(user, 'D-1042');

    expect(within(details).getByText('Оплата наличными')).toBeVisible();
    expect(within(details).queryByText('Демо-платёж онлайн')).toBeNull();
  });

  it('shows the pickup point instead of a delivery address for a pickup order', async () => {
    const user = userEvent.setup();
    seedOrders([{ patch: pickupPatch() }]);
    renderApp({ config: full, route: '/admin' });

    const details = await openDetails(user, 'D-1042');

    expect(within(details).getByText(/Самовывоз/)).toHaveTextContent(full.brand.address);
    expect(within(details).queryByText(/Доставка по адресу/)).toBeNull();
  });

  it.each(allowedActionMatrix)(
    'offers only allowed actions from $status for $fulfillment',
    async ({ status, fulfillment, expected }) => {
      const user = userEvent.setup();
      seedOrders([
        {
          patch: fulfillment === 'pickup' ? pickupPatch() : {},
          status,
        },
      ]);
      renderApp({ config: full, route: '/admin' });

      const details = await openDetails(user, 'D-1042');
      const actions = within(details).getByRole('region', { name: 'Действия с заказом D-1042' });

      expect(within(actions).queryAllByRole('button').map((button) => button.textContent)).toEqual(
        expected,
      );
    },
  );

  it('persists a status change, appends history and shows it on the order screen after a reload', async () => {
    const user = userEvent.setup();
    seedOrders([{}]);
    const first = renderApp({ config: full, route: '/admin' });

    const details = await openDetails(user, 'D-1042');
    const actions = within(details).getByRole('region', { name: 'Действия с заказом D-1042' });

    await user.click(within(actions).getByRole('button', { name: 'Принят' }));

    const list = screen.getByRole('list', { name: 'Демо-заказы' });
    const summary = within(list).getByRole('group', { name: 'Сводка заказа D-1042' });
    expect(within(summary).getByText('Принят')).toBeVisible();
    expect(within(actions).queryByRole('button', { name: 'Принят' })).toBeNull();
    expect(within(actions).getByRole('button', { name: 'Готовится' })).toBeVisible();

    const history = within(details).getByRole('list', { name: 'История статусов' });
    const entries = within(history).getAllByRole('listitem');
    expect(entries).toHaveLength(2);
    expect(entries[0]).toHaveTextContent('Новый');
    expect(entries[0]).toHaveTextContent('27.11.2026, 22:11');
    expect(entries[1]).toHaveTextContent('Принят');
    expect(entries[1]).toHaveTextContent(/\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}/);

    first.unmount();

    const second = renderApp({ config: full, route: '/admin' });
    const reloadedList = screen.getByRole('list', { name: 'Демо-заказы' });
    const reloadedSummary = within(reloadedList).getByRole('group', {
      name: 'Сводка заказа D-1042',
    });
    expect(within(reloadedSummary).getByText('Принят')).toBeVisible();
    second.unmount();

    renderApp({ config: full, route: '/order/D-1042' });
    expect(screen.getByText('Статус: Принят')).toBeVisible();
  });
});

describe('demo admin feature flag', () => {
  it('returns 404 and hides the footer link when the flag is off', () => {
    const config: SiteConfig = {
      ...full,
      features: { ...full.features, demoAdmin: false },
    };

    renderApp({ config, route: '/admin' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Демо-админка' })).toBeNull();
    expect(
      within(screen.getByRole('contentinfo')).queryByRole('link', { name: 'Демо-админка' }),
    ).toBeNull();
  });
});

describe('demo admin status filter', () => {
  it('offers a way back to all orders when a status has none', async () => {
    const user = userEvent.setup();
    seedOrders([{ patch: { createdAt: new Date('2026-11-27T09:00:00.000Z') } }]);
    renderApp({ config: full, route: '/admin' });

    const filters = screen.getByRole('group', { name: 'Фильтр по статусам' });

    await user.click(within(filters).getByRole('button', { name: 'Готовится: 0' }));

    expect(screen.getByRole('heading', { level: 2, name: 'Нет заказов с таким статусом' })).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Демо-заказы' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Показать все' }));

    expect(screen.getByRole('list', { name: 'Демо-заказы' })).toBeVisible();
  });
});
