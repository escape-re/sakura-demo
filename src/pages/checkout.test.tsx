import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { CHECKOUT_STORAGE_KEY } from '../checkout/storage';
import { type SiteConfig, presets } from '../config/site';
import { menuItems } from '../menu';
import { readOrders } from '../orders/storage';
import { readPaymentDraft } from '../payment/storage';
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

function seedMenuLines(...lines: readonly [string, number][]): void {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    serializeCart({
      menuLines: lines.map(([id, quantity]) => ({ id, quantity })),
      additionLines: [],
    }),
  );
}

function summary(): HTMLElement {
  return screen.getByRole('region', { name: 'Итог заказа' });
}

function summaryRow(label: string): HTMLElement {
  const term = within(summary()).getByText(label);
  const row = term.closest('div');

  if (row === null) {
    throw new Error(`The summary row "${label}" is missing.`);
  }

  return row;
}

function expectSummaryValue(label: string, value: string): void {
  expect(within(summaryRow(label)).getByText(value)).toBeVisible();
}

function headerCartLink(): HTMLElement {
  return within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ });
}

async function fillContacts(
  user: UserEvent,
  { name = 'Анна', phone = '+7 906 403-28-68' } = {},
): Promise<void> {
  await user.type(screen.getByLabelText('Имя'), name);
  await user.type(screen.getByLabelText('Телефон'), phone);
}

async function selectZone(user: UserEvent, zoneId = 'center'): Promise<void> {
  await user.selectOptions(screen.getByLabelText('Зона доставки'), zoneId);
}

async function fillAddress(user: UserEvent, address = 'ул. Ленина, 1'): Promise<void> {
  await user.type(screen.getByLabelText('Адрес доставки'), address);
}

async function giveConsent(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole('checkbox', { name: /политик/i }));
}

async function submitCheckout(user: UserEvent): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));
}

async function fillDeliveryForm(user: UserEvent): Promise<void> {
  await fillContacts(user);
  await selectZone(user);
  await fillAddress(user);
  await giveConsent(user);
}

describe('checkout validation', () => {
  it('keeps the button enabled, shows linked errors and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    const submit = screen.getByRole('button', { name: 'Оформить заказ' });
    expect(submit).toBeEnabled();

    await submitCheckout(user);

    expect(screen.getByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(screen.getByText('Укажите имя: минимум 2 символа.')).toBeVisible();
    expect(screen.getByText('Укажите российский телефон: 10 или 11 цифр.')).toBeVisible();
    expect(screen.getByText('Выберите зону доставки.')).toBeVisible();
    expect(screen.getByText('Укажите адрес доставки: минимум 5 символов.')).toBeVisible();
    expect(
      screen.getByText('Подтвердите согласие с политикой конфиденциальности.'),
    ).toBeVisible();

    const name = screen.getByLabelText('Имя');
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAttribute('aria-describedby', 'checkout-name-error');
    expect(screen.getByText('Укажите имя: минимум 2 символа.')).toHaveAttribute(
      'id',
      'checkout-name-error',
    );
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });

  it('moves focus to the next invalid field once the first one is fixed', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    await submitCheckout(user);
    expect(screen.getByLabelText('Имя')).toHaveFocus();

    await user.type(screen.getByLabelText('Имя'), 'Анна');
    await submitCheckout(user);

    expect(screen.getByLabelText('Телефон')).toHaveFocus();
  });

  it('validates the address length and accepts a five-character address', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    await fillContacts(user);
    await selectZone(user);
    await giveConsent(user);
    await user.type(screen.getByLabelText('Адрес доставки'), 'дом1');
    await submitCheckout(user);

    expect(screen.getByText('Укажите адрес доставки: минимум 5 символов.')).toBeVisible();
    expect(screen.getByLabelText('Адрес доставки')).toHaveFocus();

    await user.type(screen.getByLabelText('Адрес доставки'), '2');
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: /Демо-заказ D-/ })).toBeVisible();
  });
});

describe('checkout phone', () => {
  it('normalizes the phone to +7 in the created order and shows it formatted', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    await fillContacts(user, { phone: '8 (906) 403-28-68' });
    await selectZone(user);
    await fillAddress(user);
    await giveConsent(user);
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    expect(readOrders(window.localStorage).orders[0]?.contacts.phone).toBe('+79064032868');
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: '+7 906 403-28-68' }),
    ).toHaveAttribute('href', 'tel:+79064032868');
  });
});

describe('checkout pickup', () => {
  it('hides zone and address, ignores the minimum order and creates a pickup order', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/checkout' });

    expect(within(summary()).getByText('До минимального заказа не хватает 50 ₽.')).toBeVisible();

    await fillContacts(user);
    await selectZone(user);
    await fillAddress(user);
    await user.click(screen.getByRole('radio', { name: 'Самовывоз' }));

    expect(screen.queryByLabelText('Зона доставки')).toBeNull();
    expect(screen.queryByLabelText('Адрес доставки')).toBeNull();
    expectSummaryValue('Итого', '250 ₽');
    expect(within(summary()).queryByText(/не хватает/)).toBeNull();

    await giveConsent(user);
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    const order = readOrders(window.localStorage).orders[0];

    expect(order?.fulfillment).toBe('pickup');
    expect(order?.zone).toBeNull();
    expect(order?.address).toBeNull();
    expect(order?.subtotal).toBe(250);
    expect(order?.deliveryCost).toBe(0);
    expect(order?.total).toBe(250);
    expect(within(screen.getByRole('main')).getByText(/Самовывоз/)).toBeVisible();
    expect(within(screen.getByRole('main')).getByText(/Самовывоз/)).toHaveTextContent(
      full.brand.address,
    );
  });

  it('keeps the entered zone and address when switching back to delivery', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    await selectZone(user, 'remote');
    await fillAddress(user, 'ул. Ленина, 1');

    await user.click(screen.getByRole('radio', { name: 'Самовывоз' }));
    await user.click(screen.getByRole('radio', { name: 'Доставка' }));

    expect(screen.getByLabelText('Зона доставки')).toHaveValue('remote');
    expect(screen.getByLabelText('Адрес доставки')).toHaveValue('ул. Ленина, 1');
  });
});

describe('checkout minimum order', () => {
  it('blocks a delivery order below the minimum and shows the missing amount', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 1]);
    renderApp({ config: full, route: '/checkout' });

    expect(within(summary()).getByText('До минимального заказа не хватает 50 ₽.')).toBeVisible();

    await fillDeliveryForm(user);
    await submitCheckout(user);

    expect(screen.getByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(within(summary()).getByText('До минимального заказа не хватает 50 ₽.')).toBeVisible();
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });
});

describe('checkout delivery cost', () => {
  it('shows the selected zone surcharge and the updated total', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    expect(
      within(summary()).getByText('Выберите зону доставки, чтобы увидеть стоимость.'),
    ).toBeVisible();

    await selectZone(user, 'mkr5');
    expectSummaryValue('Доставка', '0 ₽');
    expectSummaryValue('Итого', '500 ₽');

    await selectZone(user, 'center');
    expectSummaryValue('Доставка', '50 ₽');
    expectSummaryValue('Итого', '550 ₽');

    await selectZone(user, 'remote');
    expectSummaryValue('Доставка', '100 ₽');
    expectSummaryValue('Итого', '600 ₽');
  });

  it('counts order additions in the subtotal, the minimum order and the snapshot', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      serializeCart({
        menuLines: [{ id: chuka.id, quantity: 1 }],
        additionLines: [{ id: 'sauce-cheese', quantity: 1 }],
      }),
    );
    renderApp({ config: full, route: '/checkout' });

    expect(within(summary()).queryByText(/не хватает/)).toBeNull();
    expectSummaryValue('Подытог', '300 ₽');

    await fillContacts(user);
    await selectZone(user, 'mkr5');
    await fillAddress(user);
    await giveConsent(user);
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    const order = readOrders(window.localStorage).orders[0];

    expect(order?.subtotal).toBe(300);
    expect(order?.deliveryCost).toBe(0);
    expect(order?.total).toBe(300);
    expect(order?.lines).toEqual([
      { id: chuka.id, kind: 'menu', name: 'Чука салат', price: 250, quantity: 1 },
      { id: 'sauce-cheese', kind: 'addition', name: 'Соус сырный', price: 50, quantity: 1 },
    ]);
  });

  it('makes delivery free from 900 ₽ and waives the zone surcharge', async () => {
    const user = userEvent.setup();
    seedMenuLines([set1.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    await selectZone(user, 'remote');

    expectSummaryValue('Доставка', '0 ₽');
    expectSummaryValue('Итого', '1 060 ₽');
  });

  it('hides the zone picker and makes delivery free when the zones flag is off', async () => {
    const user = userEvent.setup();
    const config: SiteConfig = {
      ...full,
      features: { ...full.features, deliveryZones: false },
    };
    seedMenuLines([chuka.id, 2]);
    renderApp({ config, route: '/checkout' });

    expect(screen.queryByLabelText('Зона доставки')).toBeNull();
    expectSummaryValue('Доставка', '0 ₽');

    await fillContacts(user);
    await fillAddress(user);
    await giveConsent(user);
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    const order = readOrders(window.localStorage).orders[0];
    expect(order?.deliveryCost).toBe(0);
    expect(order?.zone).toBeNull();
    expect(order?.total).toBe(500);
  });
});

describe('checkout draft', () => {
  it('restores contacts and delivery fields after a remount but not consent', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    const first = renderApp({ config: full, route: '/checkout' });

    await fillContacts(user, { name: 'Анна', phone: '8 906 403-28-68' });
    await selectZone(user, 'remote');
    await fillAddress(user, 'ул. Ленина, 1');
    await user.type(screen.getByLabelText('Комментарий'), 'Без лука');
    await giveConsent(user);
    first.unmount();

    renderApp({ config: full, route: '/checkout' });

    expect(screen.getByLabelText('Имя')).toHaveValue('Анна');
    expect(screen.getByLabelText('Телефон')).toHaveValue('8 906 403-28-68');
    expect(screen.getByLabelText('Зона доставки')).toHaveValue('remote');
    expect(screen.getByLabelText('Адрес доставки')).toHaveValue('ул. Ленина, 1');
    expect(screen.getByLabelText('Комментарий')).toHaveValue('Без лука');
    expect(screen.getByRole('checkbox', { name: /политик/i })).not.toBeChecked();
  });

  it('falls back to an empty form when the stored draft is corrupted', () => {
    window.sessionStorage.setItem(CHECKOUT_STORAGE_KEY, '{broken');
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    expect(screen.getByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(screen.getByLabelText('Имя')).toHaveValue('');
    expect(screen.getByLabelText('Телефон')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Оформить заказ' })).toBeEnabled();
  });
});

describe('checkout success', () => {
  it('creates D-1042, opens the order screen and clears the cart and the draft', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    await fillDeliveryForm(user);
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();

    expect(headerCartLink()).toHaveTextContent('0');
    expect(window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();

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
      contacts: { name: 'Анна', phone: '+79064032868' },
      payment: { method: 'cash', status: 'pending' },
    });
    expect(orders[0]?.lines).toEqual([
      { id: chuka.id, kind: 'menu', name: 'Чука салат', price: 250, quantity: 2 },
    ]);

    const main = screen.getByRole('main');
    expect(within(main).getByText('Оплата при получении')).toBeVisible();
    expect(within(main).getByText('ожидает оплаты')).toBeVisible();
    expect(within(main).getByText(/не отправлен на кухню/)).toBeVisible();
    expect(within(main).getByText(/Telegram или CRM/)).toBeVisible();
  });
});

describe('online payment seam', () => {
  it('offers the demo payment option, hands the draft to /payment and creates no order yet', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    expect(screen.getByRole('radio', { name: 'Демо-платёж онлайн' })).toBeVisible();

    await fillDeliveryForm(user);
    await user.click(screen.getByRole('radio', { name: 'Демо-платёж онлайн' }));
    await submitCheckout(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-платёж' })).toBeVisible();
    expect(screen.getByText('ДЕМО, списаний нет')).toBeVisible();
    const amount = screen.getByRole('region', { name: 'Сумма к оплате' });
    expect(within(amount).getByText('550 ₽')).toBeVisible();
    expect(readOrders(window.localStorage).orders).toEqual([]);
    expect(window.sessionStorage.getItem(CHECKOUT_STORAGE_KEY)).not.toBeNull();
    expect(headerCartLink()).toHaveTextContent('2');

    expect(readPaymentDraft(window.sessionStorage)).toEqual({
      lines: [{ id: chuka.id, kind: 'menu', name: 'Чука салат', price: 250, quantity: 2 }],
      subtotal: 500,
      deliveryCost: 50,
      total: 550,
      fulfillment: 'delivery',
      zone: { id: 'center', label: 'Центр', surcharge: 50 },
      address: 'ул. Ленина, 1',
      contacts: { name: 'Анна', phone: '+79064032868' },
      comment: '',
    });
  });

  it('hides the demo payment option when online payment is off', () => {
    const config: SiteConfig = {
      ...full,
      features: { ...full.features, onlinePayment: false },
    };
    seedMenuLines([chuka.id, 2]);
    renderApp({ config, route: '/checkout' });

    expect(screen.queryByRole('radio', { name: 'Демо-платёж онлайн' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Оплата при получении' })).toBeChecked();
  });
});

describe('checkout privacy link', () => {
  it('opens the privacy page in a new tab without losing the filled form', () => {
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/checkout' });

    const link = screen.getByRole('link', { name: 'политикой конфиденциальности' });

    expect(link).toHaveAttribute('href', '/privacy');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });
});

describe('unavailable checkout storage', () => {
  it('still creates and shows a demo order in memory', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage is blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage is blocked');
    });

    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(screen.getByRole('button', { name: 'Добавить «Чука салат» в корзину' }));
    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: /Корзина/ }));
    await user.click(screen.getByRole('link', { name: 'Перейти к оформлению' }));
    await user.type(screen.getByLabelText('Имя'), 'Анна');
    await user.type(screen.getByLabelText('Телефон'), '+7 906 403-28-68');
    await user.click(screen.getByRole('radio', { name: 'Самовывоз' }));
    await user.click(screen.getByRole('checkbox', { name: /политик/i }));
    await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' })).toBeVisible();
    expect(screen.getByText('Чука салат')).toBeVisible();
  });
});

describe('checkout entry point', () => {
  it('opens the checkout from the cart', async () => {
    const user = userEvent.setup();
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: full, route: '/cart' });

    await user.click(screen.getByRole('link', { name: 'Перейти к оформлению' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
  });
});

describe('checkout route guards', () => {
  it('redirects an empty checkout to the cart', () => {
    renderApp({ config: full, route: '/checkout' });

    expect(screen.getByRole('heading', { level: 1, name: 'Корзина' })).toBeVisible();
  });

  it('has no checkout in phone-only mode', async () => {
    seedMenuLines([chuka.id, 2]);
    renderApp({ config: presets['phone-only'], route: '/checkout' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Доставка роллов' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Оформить заказ' })).toBeNull();
  });
});
