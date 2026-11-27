import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { NavigationType } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { CHECKOUT_STORAGE_KEY } from '../checkout/storage';
import { type SiteConfig, presets } from '../config/site';
import { menuItems } from '../menu';
import { readOrders } from '../orders/storage';
import { createPaymentDraft, type PaymentDraft, type PaymentDraftInput } from '../payment/payment';
import { PAYMENT_STORAGE_KEY, readPaymentDraft, writePaymentDraft } from '../payment/storage';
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

function seedCart(...lines: readonly [string, number][]): void {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    serializeCart({
      menuLines: lines.map(([id, quantity]) => ({ id, quantity })),
      additionLines: [],
    }),
  );
}

function seedPaymentDraft(overrides: Partial<PaymentDraftInput> = {}): PaymentDraft {
  const draft = createPaymentDraft({
    lines: [{ id: chuka.id, kind: 'menu', name: chuka.name, price: chuka.price, quantity: 2 }],
    subtotal: 500,
    deliveryCost: 50,
    fulfillment: 'delivery',
    zone: { id: 'center', label: 'Центр', surcharge: 50 },
    address: 'ул. Ленина, 1',
    contacts: { name: 'Анна', phone: '+79064032868' },
    comment: '',
    ...overrides,
  });
  writePaymentDraft(window.sessionStorage, draft);

  return draft;
}

function headerCartLink(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ });
}

const paymentBanner = 'ДЕМО, списаний нет';

describe('payment route guards', () => {
  it('redirects a deep link without a payment draft to checkout', async () => {
    seedCart([chuka.id, 2]);
    renderApp({ config: full, route: '/payment' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(screen.queryByText(paymentBanner)).toBeNull();
  });

  it('redirects to checkout when online payment is off', async () => {
    const config: SiteConfig = {
      ...full,
      features: { ...full.features, onlinePayment: false },
    };
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({ config, route: '/payment' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(screen.queryByText(paymentBanner)).toBeNull();
  });

  it('treats a corrupted draft as absent and redirects to checkout', async () => {
    seedCart([chuka.id, 2]);
    window.sessionStorage.setItem(PAYMENT_STORAGE_KEY, '{broken');
    renderApp({ config: full, route: '/payment' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
  });

  it('keeps phone-only visitors away from the payment screen', async () => {
    seedPaymentDraft();
    renderApp({ config: presets['phone-only'], route: '/payment' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Доставка роллов' }),
    ).toBeVisible();
    expect(screen.queryByText(paymentBanner)).toBeNull();
  });

  it('opens the payment screen with a valid draft and the flag on', () => {
    seedPaymentDraft();
    renderApp({ config: full, route: '/payment' });

    expect(screen.getByRole('heading', { level: 1, name: 'Демо-платёж' })).toBeVisible();
  });
});

describe('demo payment screen', () => {
  it('shows the demo banner, the amount and the composition without card fields', () => {
    seedPaymentDraft();
    renderApp({ config: full, route: '/payment' });

    expect(screen.getByText(paymentBanner)).toBeVisible();
    expect(screen.getByText(/Карта не вводится/)).toBeVisible();

    const amount = screen.getByRole('region', { name: 'Сумма к оплате' });
    expect(within(amount).getByText('Подытог')).toBeVisible();
    expect(within(amount).getByText('500 ₽')).toBeVisible();
    expect(within(amount).getByText('Доставка')).toBeVisible();
    expect(within(amount).getByText('50 ₽')).toBeVisible();
    expect(within(amount).getByText('Итого')).toBeVisible();
    expect(within(amount).getByText('550 ₽')).toBeVisible();

    const composition = screen.getByRole('list', { name: 'Состав заказа' });
    expect(within(composition).getByText('Чука салат')).toBeVisible();
    expect(within(composition).getByText('2 × 250 ₽')).toBeVisible();
    expect(within(composition).getByText('500 ₽')).toBeVisible();

    expect(screen.getByRole('button', { name: 'Оплатить демо-заказ' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Смоделировать отказ банка' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Вернуться к оформлению' })).toHaveAttribute(
      'href',
      '/checkout',
    );

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByLabelText(/карт|CVV|CVC|срок действия/iu)).toBeNull();
    expect(screen.queryByText(/введите номер/iu)).toBeNull();
  });
});

describe('demo payment success', () => {
  it('creates a paid demo order, clears the cart and the drafts and opens the order screen', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({ config: full, route: '/payment' });

    await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();

    const orders = readOrders(window.localStorage).orders;
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      number: 'D-1042',
      status: 'new',
      fulfillment: 'delivery',
      subtotal: 500,
      deliveryCost: 50,
      total: 550,
      address: 'ул. Ленина, 1',
      zone: { id: 'center', label: 'Центр', surcharge: 50 },
      contacts: { name: 'Анна', phone: '+79064032868' },
      comment: '',
      payment: { method: 'online', status: 'paid' },
    });
    expect(orders[0]?.lines).toEqual([
      { id: chuka.id, kind: 'menu', name: 'Чука салат', price: 250, quantity: 2 },
    ]);

    const main = screen.getByRole('main');
    expect(within(main).getByText('оплачен')).toBeVisible();
    expect(within(main).getByText('Демо-платёж онлайн')).toBeVisible();

    expect(window.sessionStorage.getItem(PAYMENT_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ }),
    ).toHaveTextContent('0');
  });

  it('does not show the payment screen again on a direct deep link after success', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    const first = renderApp({ config: full, route: '/payment' });

    await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    first.unmount();

    renderApp({ config: full, route: '/payment' });

    expect(screen.getByRole('heading', { level: 1, name: 'Корзина' })).toBeVisible();
    expect(screen.queryByText(paymentBanner)).toBeNull();
  });

  it('replaces the payment history entry so Back cannot return to it', async () => {
    const user = userEvent.setup();
    const navigationTypes: NavigationType[] = [];
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({
      config: full,
      route: '/payment',
      onNavigationType: (type) => navigationTypes.push(type),
    });

    await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(navigationTypes.at(-1)).toBe('REPLACE');
  });
});

describe('demo payment failure', () => {
  it('shows the exact decline, creates no order and keeps the draft and the cart', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    const draft = seedPaymentDraft();
    renderApp({ config: full, route: '/payment' });

    await user.click(screen.getByRole('button', { name: 'Смоделировать отказ банка' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Банк отклонил демо-платёж. Деньги не списаны',
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Демо-платёж' })).toBeVisible();
    expect(readOrders(window.localStorage).orders).toEqual([]);
    expect(readPaymentDraft(window.sessionStorage)).toEqual(draft);
    expect(headerCartLink()).toHaveTextContent('2');

    // The decline is a deterministic state, not a one-off random outcome.
    await user.click(screen.getByRole('button', { name: 'Смоделировать отказ банка' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Банк отклонил демо-платёж. Деньги не списаны',
    );
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });

  it('lets the visitor retry after a decline and then creates the paid order', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({ config: full, route: '/payment' });

    await user.click(screen.getByRole('button', { name: 'Смоделировать отказ банка' }));
    expect(screen.getByRole('alert')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(readOrders(window.localStorage).orders[0]?.payment).toEqual({
      method: 'online',
      status: 'paid',
    });
    expect(window.sessionStorage.getItem(PAYMENT_STORAGE_KEY)).toBeNull();
    expect(headerCartLink()).toHaveTextContent('0');
  });
});

describe('demo payment network', () => {
  it('simulates the decline and the success without any network request', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');

    try {
      seedCart([chuka.id, 2]);
      seedPaymentDraft();
      renderApp({ config: full, route: '/payment' });

      await user.click(screen.getByRole('button', { name: 'Смоделировать отказ банка' }));
      expect(screen.getByRole('alert')).toBeVisible();

      await user.click(screen.getByRole('button', { name: 'Оплатить демо-заказ' }));
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
      ).toBeVisible();

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(openSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('payment draft and cash orders', () => {
  it('clears a stale payment draft when a cash order is placed', async () => {
    const user = userEvent.setup();
    seedCart([chuka.id, 2]);
    seedPaymentDraft();
    renderApp({ config: full, route: '/checkout' });

    await user.type(screen.getByLabelText('Имя'), 'Анна');
    await user.type(screen.getByLabelText('Телефон'), '+7 906 403-28-68');
    await user.click(screen.getByRole('radio', { name: 'Самовывоз' }));
    await user.click(screen.getByRole('checkbox', { name: /политик/i }));
    await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(readPaymentDraft(window.sessionStorage)).toBeNull();
  });
});
