import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { type SiteConfig, presets } from '../config/site';
import { menuItems } from '../menu';
import { appendDemoOrder } from '../orders/order';
import { ORDERS_STORAGE_KEY, serializeOrders } from '../orders/storage';
import type { NewOrderInput } from '../orders/types';
import { createPaymentDraft } from '../payment/payment';
import { writePaymentDraft } from '../payment/storage';
import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { renderApp } from '../test/render-app';

const metrikaConfig: SiteConfig = { ...presets.full, metrikaId: '12345678' };

let calls: unknown[][] = [];

beforeEach(() => {
  calls = [];
  window.ym = (...args: unknown[]) => {
    calls.push(args);
  };
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function initCalls(): readonly unknown[][] {
  return calls.filter((call) => call[1] === 'init');
}

function hitPaths(): string[] {
  return calls.flatMap((call) => (call[1] === 'hit' ? [String(call[2])] : []));
}

function goalCall(name: string): Record<string, unknown> | null {
  const call = calls.find((candidate) => candidate[1] === 'reachGoal' && candidate[2] === name);
  const params = call?.[3];

  return isRecord(params) ? params : null;
}

function goalNames(): string[] {
  return calls.flatMap((call) =>
    call[1] === 'reachGoal' && typeof call[2] === 'string' ? [call[2]] : [],
  );
}

function scriptTags(): HTMLScriptElement[] {
  return Array.from(
    document.querySelectorAll<HTMLScriptElement>('script[data-sakura-metrika-id]'),
  );
}

function menuItem(name: string): (typeof menuItems)[number] {
  const item = menuItems.find((candidate) => candidate.name === name);

  if (item === undefined) {
    throw new Error(`Menu item "${name}" is missing from the snapshot.`);
  }

  return item;
}

const chuka = menuItem('Чука салат');

function seedCart(...lines: readonly [string, number][]): void {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    serializeCart({
      menuLines: lines.map(([id, quantity]) => ({ id, quantity })),
      additionLines: [],
    }),
  );
}

function seedPaymentDraft(): void {
  writePaymentDraft(
    window.sessionStorage,
    createPaymentDraft({
      lines: [{ id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 2 }],
      subtotal: 500,
      deliveryCost: 50,
      fulfillment: 'delivery',
      zone: { id: 'center', label: 'Центр', surcharge: 50 },
      address: 'ул. Ленина, 1',
      contacts: { name: 'Анна', phone: '+79064032868' },
      comment: '',
    }),
  );
}

function seedOrder(): void {
  const input: NewOrderInput = {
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
  };
  const next = appendDemoOrder({ orders: [], lastNumber: 1041 }, input);
  window.localStorage.setItem(ORDERS_STORAGE_KEY, serializeOrders(next.state));
}

async function fillCheckout(
  user: ReturnType<typeof userEvent.setup>,
  {
    name = 'Анна Секретова',
    phone = '+7 906 403-28-68',
    address = 'ул. Ленина, 1',
    comment = 'Позвонить заранее',
  } = {},
): Promise<void> {
  await user.type(screen.getByLabelText('Имя'), name);
  await user.type(screen.getByLabelText('Телефон'), phone);
  await user.selectOptions(screen.getByLabelText('Зона доставки'), 'center');
  await user.type(screen.getByLabelText('Адрес доставки'), address);
  await user.type(screen.getByLabelText('Комментарий'), comment);
  await user.click(screen.getByRole('checkbox', { name: /политик/i }));
}

async function submitCheckout(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));
}

function phoneLink(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('link', { name: 'Позвонить' });
}

function collectKeys(value: unknown, keys: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectKeys(item, keys);
    }

    return;
  }

  if (isRecord(value)) {
    for (const [key, nested] of Object.entries(value)) {
      keys.add(key);
      collectKeys(nested, keys);
    }
  }
}

function eventParams(): Record<string, unknown>[] {
  return calls.flatMap((call) => {
    if (call[1] !== 'hit' && call[1] !== 'reachGoal') {
      return [];
    }

    const params = call[3];

    return isRecord(params) ? [params] : [];
  });
}

describe('counter lifecycle', () => {
  it('loads the counter once across a remount', () => {
    const first = renderApp({ config: metrikaConfig });

    first.unmount();

    renderApp({ config: metrikaConfig });

    expect(scriptTags()).toHaveLength(1);
    expect(initCalls()).toHaveLength(1);
  });

  it('sends a page view on the first render and on every route change', async () => {
    const user = userEvent.setup();
    renderApp({ config: metrikaConfig, route: '/about' });

    expect(hitPaths()).toEqual(['/about']);

    await user.click(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Контакты' }),
    );

    expect(await screen.findByRole('heading', { level: 1, name: 'Контакты' })).toBeVisible();
    expect(hitPaths()).toEqual(['/about', '/contacts']);
  });

  it('keeps the demo silent and working without a counter id', async () => {
    const user = userEvent.setup();
    renderApp({ config: presets.full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Добавить «Чука салат» в корзину' }));

    expect(scriptTags()).toEqual([]);
    expect(calls).toEqual([]);
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ }),
    ).toHaveTextContent('1');
  });
});

describe('cart events', () => {
  it('tracks add_to_cart with the item id and quantity', async () => {
    const user = userEvent.setup();
    renderApp({ config: metrikaConfig, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Добавить «Чука салат» в корзину' }));

    expect(goalCall('add_to_cart')).toEqual({ itemId: chuka.id, quantity: 1 });
  });

  it('tracks remove_from_cart when a line is removed', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    renderApp({ config: metrikaConfig, route: '/cart' });

    await user.click(screen.getByRole('button', { name: 'Удалить «Чука салат»' }));

    expect(goalCall('remove_from_cart')).toEqual({ itemId: chuka.id, quantity: 2 });
  });
});

describe('checkout and order events', () => {
  it('tracks begin_checkout when checkout opens with a non-empty cart', () => {
    seedCart([chuka.id, 2]);
    renderApp({ config: metrikaConfig, route: '/checkout' });

    expect(goalCall('begin_checkout')).toEqual({
      items: [{ itemId: chuka.id, quantity: 2 }],
    });
    expect(goalNames().filter((name) => name === 'begin_checkout')).toHaveLength(1);
  });

  it('tracks order_created for the cash-on-delivery flow', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    renderApp({ config: metrikaConfig, route: '/checkout' });

    await fillCheckout(user);
    await submitCheckout(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(goalCall('order_created')).toEqual({
      orderNumber: 'D-1042',
      paymentMethod: 'cash',
      fulfillment: 'delivery',
    });
  });

  it('tracks demo_payment_fail and keeps the visitor on the payment screen', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({ config: metrikaConfig, route: '/payment' });

    await user.click(screen.getByRole('button', { name: 'Смоделировать отказ банка' }));

    expect(goalCall('demo_payment_fail')).toEqual({});
    expect(screen.getByRole('heading', { level: 1, name: 'Демо-платёж' })).toBeVisible();
    expect(goalNames()).not.toContain('demo_payment_success');
    expect(goalNames()).not.toContain('order_created');
  });

  it('tracks demo_payment_success and order_created after a successful online payment', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({ config: metrikaConfig, route: '/payment' });

    await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(goalCall('demo_payment_success')).toEqual({
      orderNumber: 'D-1042',
      paymentMethod: 'online',
    });
    expect(goalCall('order_created')).toEqual({
      orderNumber: 'D-1042',
      paymentMethod: 'online',
      fulfillment: 'delivery',
    });
  });
});

describe('phone and admin events', () => {
  it('tracks phone_click for a tel link without sending the phone number', async () => {
    const user = userEvent.setup();
    renderApp({ config: metrikaConfig, route: '/contacts' });

    const link = phoneLink();
    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);

    expect(goalCall('phone_click')).toEqual({});
  });

  it('tracks phone_click from the phone-only dialog call action', async () => {
    const user = userEvent.setup();
    const phoneOnlyWithCounter: SiteConfig = {
      ...presets['phone-only'],
      metrikaId: '12345678',
    };
    renderApp({ config: phoneOnlyWithCounter, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });
    const call = within(dialog).getByRole('link', { name: /Позвонить/ });
    call.addEventListener('click', (event) => event.preventDefault());
    await user.click(call);

    expect(goalCall('phone_click')).toEqual({});
  });

  it('tracks admin_status_change with the order number and both statuses', async () => {
    const user = userEvent.setup();
    seedOrder();
    renderApp({ config: metrikaConfig, route: '/admin' });

    await user.click(screen.getByRole('button', { name: 'Детали заказа D-1042' }));
    const details = screen.getByRole('region', { name: 'Детали заказа D-1042' });
    await user.click(within(details).getByRole('button', { name: 'Принят' }));

    expect(goalCall('admin_status_change')).toEqual({
      orderNumber: 'D-1042',
      from: 'new',
      to: 'accepted',
    });
  });
});

describe('analytics privacy', () => {
  it('never sends the name, phone, address or comment through any event', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    renderApp({ config: metrikaConfig, route: '/checkout' });

    const link = phoneLink();
    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);

    await fillCheckout(user);
    await user.click(screen.getByRole('radio', { name: 'Демо-платёж онлайн' }));
    await submitCheckout(user);

    await screen.findByRole('heading', { level: 1, name: 'Демо-платёж' });
    await user.click(screen.getByRole('button', { name: 'Смоделировать отказ банка' }));
    await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));

    await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' });

    const params = eventParams();
    const keys = new Set<string>();
    for (const item of params) {
      collectKeys(item, keys);
    }

    for (const forbiddenKey of ['name', 'phone', 'address', 'comment']) {
      expect(keys).not.toContain(forbiddenKey);
    }

    const serialized = JSON.stringify(params);
    for (const value of [
      'Анна Секретова',
      '+7 906 403-28-68',
      '79064032868',
      'ул. Ленина, 1',
      'Позвонить заранее',
    ]) {
      expect(serialized).not.toContain(value);
    }

    expect(goalNames()).toEqual(
      expect.arrayContaining([
        'begin_checkout',
        'phone_click',
        'demo_payment_fail',
        'demo_payment_success',
        'order_created',
      ]),
    );
  });
});
