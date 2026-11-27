import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { PAYMENT_DEMO_BANNER } from '../app/copy';
import { CART_STORAGE_KEY, serializeCart } from '../cart/storage';
import { type FeatureFlags, type SiteConfig, presets } from '../config/site';
import { menuItems } from '../menu';
import { readOrders } from '../orders/storage';
import { createPaymentDraft } from '../payment/payment';
import { writePaymentDraft } from '../payment/storage';
import { reviews } from '../reviews';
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
const firstReviewText = reviews[0]?.text ?? '';

if (firstReviewText === '') {
  throw new Error('The reviews snapshot must keep at least one review.');
}

/** Every flag variant starts from the complete preset, so only one feature changes. */
function configWith(overrides: Partial<FeatureFlags>): SiteConfig {
  return { ...full, features: { ...full.features, ...overrides } };
}

function header(): HTMLElement {
  return screen.getByRole('banner');
}

function footer(): HTMLElement {
  return screen.getByRole('contentinfo');
}

function main(): HTMLElement {
  return screen.getByRole('main');
}

function headerLink(name: string | RegExp): HTMLElement {
  return within(header()).getByRole('link', { name });
}

function footerLink(name: string): HTMLElement {
  return within(footer()).getByRole('link', { name });
}

function seedCart(quantity: number): void {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    serializeCart({
      menuLines: [{ id: chuka.id, quantity }],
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

function checkoutSummary(): HTMLElement {
  return screen.getByRole('region', { name: 'Итог заказа' });
}

function expectSummaryValue(label: string, value: string): void {
  const term = within(checkoutSummary()).getByText(label);
  const row = term.closest('div');

  if (row === null) {
    throw new Error(`The checkout summary row "${label}" is missing.`);
  }

  expect(within(row).getByText(value)).toBeVisible();
}

async function fillDeliveryForm(user: UserEvent): Promise<void> {
  await user.type(screen.getByLabelText('Имя'), 'Анна');
  await user.type(screen.getByLabelText('Телефон'), '+7 906 403-28-68');
  await user.type(screen.getByLabelText('Адрес доставки'), 'ул. Ленина, 1');
  await user.click(screen.getByRole('checkbox', { name: /политик/iu }));
}

function internalHrefs(): string[] {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')).map(
    (anchor) => anchor.getAttribute('href') ?? '',
  );
}

describe('full preset', () => {
  it('exposes the cart, reviews and the demo admin in the shell', () => {
    renderApp({ config: full, route: '/' });

    expect(headerLink(/Корзина/)).toHaveAttribute('href', '/cart');
    expect(headerLink('Отзывы')).toHaveAttribute('href', '/reviews');
    expect(screen.getByRole('region', { name: 'Отзывы' })).toBeVisible();
    expect(footerLink('Демо-админка')).toHaveAttribute('href', '/admin');
  });

  it('offers add controls and the quantity picker in the item dialog', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    expect(
      screen.getByRole('button', { name: `Добавить «${chuka.name}» в корзину` }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }));

    const dialog = screen.getByRole('dialog', { name: chuka.name });
    expect(within(dialog).getByRole('group', { name: /Количество/u })).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Добавить в корзину' })).toBeVisible();
  });

  it('offers delivery zones and online payment at checkout', () => {
    seedCart(2);
    renderApp({ config: full, route: '/checkout' });

    expect(screen.getByLabelText('Зона доставки')).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Демо-платёж онлайн' })).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Оплата при получении' })).toBeVisible();
  });

  it('opens the demo payment, reviews and demo admin screens', () => {
    seedCart(2);
    seedPaymentDraft();

    const payment = renderApp({ config: full, route: '/payment' });
    expect(screen.getByRole('heading', { level: 1, name: 'Демо-платёж' })).toBeVisible();
    payment.unmount();

    const reviewsView = renderApp({ config: full, route: '/reviews' });
    expect(screen.getByRole('heading', { level: 1, name: 'Отзывы' })).toBeVisible();
    reviewsView.unmount();

    renderApp({ config: full, route: '/admin' });
    expect(screen.getByRole('heading', { level: 1, name: 'Демо-админка' })).toBeVisible();
  });
});

describe('phone-only preset', () => {
  const firstPhone = phoneOnly.brand.phones[0];

  if (firstPhone === undefined) {
    throw new Error('The phone-only preset must keep at least one phone.');
  }

  it('hides the cart and add controls and keeps the first phone in the header', () => {
    renderApp({ config: phoneOnly, route: '/menu/sushi' });

    expect(within(header()).queryByRole('link', { name: /Корзина/u })).toBeNull();
    expect(within(header()).getByRole('link', { name: 'Позвонить' })).toHaveAttribute(
      'href',
      `tel:${firstPhone.tel}`,
    );
    expect(screen.queryByRole('button', { name: /^Добавить/u })).toBeNull();
    expect(screen.queryByRole('group', { name: /Количество/u })).toBeNull();

    expect(screen.getByRole('heading', { level: 1, name: 'Меню' })).toBeVisible();
    expect(screen.getByText('7 позиций')).toBeVisible();
  });

  it.each(['/cart', '/checkout', '/payment', '/order/D-1042'])(
    'redirects %s to the home page',
    async (route) => {
      renderApp({ config: phoneOnly, route });

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Доставка роллов' }),
      ).toBeVisible();
      expect(within(header()).queryByRole('link', { name: /Корзина/u })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Оформить заказ' })).toBeNull();
      expect(screen.queryByText(PAYMENT_DEMO_BANNER)).toBeNull();
    },
  );

  it('keeps reviews visible and browsable', () => {
    const home = renderApp({ config: phoneOnly, route: '/' });

    expect(headerLink('Отзывы')).toHaveAttribute('href', '/reviews');
    expect(screen.getByRole('region', { name: 'Отзывы' })).toBeVisible();
    home.unmount();

    const reviewsView = renderApp({ config: phoneOnly, route: '/reviews' });
    expect(screen.getByRole('heading', { level: 1, name: 'Отзывы' })).toBeVisible();
    expect(screen.getByText(firstReviewText)).toBeVisible();
    reviewsView.unmount();
  });

  it('keeps menu and content pages browsable', () => {
    const menu = renderApp({ config: phoneOnly, route: '/menu/rolls/klassicheskie' });
    expect(screen.getByRole('heading', { level: 1, name: 'Меню' })).toBeVisible();
    expect(screen.getByText('14 позиций')).toBeVisible();
    menu.unmount();

    const about = renderApp({ config: phoneOnly, route: '/about' });
    expect(screen.getByRole('heading', { level: 1, name: 'О нас' })).toBeVisible();
    about.unmount();

    const contacts = renderApp({ config: phoneOnly, route: '/contacts' });
    expect(screen.getByRole('heading', { level: 1, name: 'Контакты' })).toBeVisible();
    contacts.unmount();

    renderApp({ config: phoneOnly, route: '/privacy' });
    expect(screen.getByRole('heading', { level: 1, name: /Политик/u })).toBeVisible();
  });

  it('hides the demo admin link and the admin route', () => {
    const home = renderApp({ config: phoneOnly, route: '/' });
    expect(within(footer()).queryByRole('link', { name: 'Демо-админка' })).toBeNull();
    home.unmount();

    renderApp({ config: phoneOnly, route: '/admin' });
    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
  });

  it('has no links to the screens the preset disables', () => {
    const guarded = /^\/(?:cart|checkout|payment|order|admin)(?:\/|$)/u;
    const routes = ['/', '/menu/sushi', '/about', '/contacts', '/reviews', '/privacy'];

    for (const route of routes) {
      const view = renderApp({ config: phoneOnly, route });
      const hrefs = internalHrefs();

      expect(hrefs.length, `expected internal links on ${route}`).toBeGreaterThan(0);

      for (const href of hrefs) {
        expect(href, `${route} links to the guarded screen ${href}`).not.toMatch(guarded);
      }

      view.unmount();
    }
  });

  it('has no inert controls: every visible button opens the item dialog', async () => {
    const user = userEvent.setup();
    const routes = ['/', '/menu/sushi', '/about', '/contacts', '/reviews', '/privacy'];

    for (const route of routes) {
      const view = renderApp({ config: phoneOnly, route });

      expect(screen.queryAllByRole('textbox'), `text inputs on ${route}`).toHaveLength(0);
      expect(screen.queryAllByRole('combobox'), `selects on ${route}`).toHaveLength(0);
      expect(screen.queryAllByRole('radio'), `radios on ${route}`).toHaveLength(0);
      expect(screen.queryAllByRole('checkbox'), `checkboxes on ${route}`).toHaveLength(0);
      expect(screen.queryAllByRole('spinbutton'), `number inputs on ${route}`).toHaveLength(0);

      const buttons = screen.queryAllByRole('button');

      for (const button of buttons) {
        expect(button, `button "${button.textContent ?? ''}" on ${route}`).toHaveAttribute(
          'aria-haspopup',
          'dialog',
        );

        await user.click(button);

        const dialog = screen.getByRole('dialog');
        const dialogButtons = within(dialog).queryAllByRole('button');

        expect(dialogButtons).toHaveLength(1);
        expect(dialogButtons[0]).toHaveAccessibleName('Закрыть');
        expect(within(dialog).queryByRole('group', { name: /Количество/u })).toBeNull();
        expect(within(dialog).queryByRole('button', { name: /Добавить/u })).toBeNull();
        expect(within(dialog).getByRole('link', { name: /Позвонить/u })).toHaveAttribute(
          'href',
          `tel:${firstPhone.tel}`,
        );

        await user.click(dialogButtons[0] as HTMLElement);

        expect(screen.queryByRole('dialog')).toBeNull();
      }

      view.unmount();
    }
  });
});

describe('onlinePayment flag', () => {
  it('offers only cash on delivery and leaves the other features intact', () => {
    seedCart(2);
    renderApp({ config: configWith({ onlinePayment: false }), route: '/checkout' });

    expect(screen.queryByRole('radio', { name: 'Демо-платёж онлайн' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Оплата при получении' })).toBeChecked();
    expect(within(main()).queryByText(/онлайн|демо-платёж|списаний/iu)).toBeNull();

    expect(screen.getByLabelText('Зона доставки')).toBeVisible();
    expect(headerLink(/Корзина/)).toBeVisible();
    expect(headerLink('Отзывы')).toBeVisible();
    expect(footerLink('Демо-админка')).toBeVisible();
  });

  it('redirects /payment to checkout without creating an order', async () => {
    seedCart(2);
    seedPaymentDraft();
    renderApp({ config: configWith({ onlinePayment: false }), route: '/payment' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(screen.queryByText(PAYMENT_DEMO_BANNER)).toBeNull();
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });

  it('places a cash on delivery order', async () => {
    const user = userEvent.setup();
    seedCart(2);
    renderApp({ config: configWith({ onlinePayment: false }), route: '/checkout' });

    await fillDeliveryForm(user);
    await user.selectOptions(screen.getByLabelText('Зона доставки'), 'center');
    await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();
    expect(readOrders(window.localStorage).orders[0]?.payment).toEqual({
      method: 'cash',
      status: 'pending',
    });
  });
});

describe('deliveryZones flag', () => {
  it('hides the zone picker, makes delivery free and keeps the other features', () => {
    seedCart(2);
    renderApp({ config: configWith({ deliveryZones: false }), route: '/checkout' });

    expect(screen.queryByLabelText('Зона доставки')).toBeNull();
    expectSummaryValue('Доставка', '0 ₽');

    expect(screen.getByRole('radio', { name: 'Демо-платёж онлайн' })).toBeVisible();
    expect(headerLink('Отзывы')).toBeVisible();
    expect(footerLink('Демо-админка')).toBeVisible();
  });

  it('still blocks a delivery order below the minimum', async () => {
    const user = userEvent.setup();
    seedCart(1);
    renderApp({ config: configWith({ deliveryZones: false }), route: '/checkout' });

    await fillDeliveryForm(user);
    await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Оформление' })).toBeVisible();
    expect(within(checkoutSummary()).getByText('До минимального заказа не хватает 50 ₽.')).toBeVisible();
    expect(readOrders(window.localStorage).orders).toEqual([]);
  });

  it('creates an order without a zone snapshot and with free delivery', async () => {
    const user = userEvent.setup();
    seedCart(2);
    renderApp({ config: configWith({ deliveryZones: false }), route: '/checkout' });

    await fillDeliveryForm(user);
    await user.click(screen.getByRole('button', { name: 'Оформить заказ' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }),
    ).toBeVisible();

    const order = readOrders(window.localStorage).orders[0];

    expect(order?.zone).toBeNull();
    expect(order?.deliveryCost).toBe(0);
    expect(order?.total).toBe(500);
  });

  it('hides the free-delivery progress in the cart', () => {
    seedCart(1);
    renderApp({ config: configWith({ deliveryZones: false }), route: '/cart' });

    expect(screen.getByRole('progressbar', { name: 'Минимальный заказ' })).toBeVisible();
    expect(screen.queryByRole('progressbar', { name: 'Бесплатная доставка' })).toBeNull();
    expect(screen.queryByText(/до бесплатной доставки/iu)).toBeNull();
    expect(screen.getByText('Доставка бесплатно.')).toBeVisible();
  });
});

describe('reviews flag', () => {
  it('removes the nav item and the home preview', () => {
    renderApp({ config: configWith({ reviews: false }), route: '/' });

    expect(within(header()).queryByRole('link', { name: 'Отзывы' })).toBeNull();
    expect(within(footer()).queryByRole('link', { name: 'Отзывы' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Отзывы' })).toBeNull();
    expect(screen.queryByText(firstReviewText)).toBeNull();

    expect(headerLink(/Корзина/)).toBeVisible();
    expect(footerLink('Демо-админка')).toBeVisible();
  });

  it('removes the about quote and its link', () => {
    renderApp({ config: configWith({ reviews: false }), route: '/about' });

    expect(screen.queryByText(firstReviewText)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Отзывы гостей' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Все отзывы' })).toBeNull();
  });

  it('returns 404 for the reviews route', () => {
    renderApp({ config: configWith({ reviews: false }), route: '/reviews' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.queryByText(firstReviewText)).toBeNull();
  });
});

describe('demoAdmin flag', () => {
  it('removes the footer link and the admin route but keeps the other features', () => {
    const home = renderApp({ config: configWith({ demoAdmin: false }), route: '/' });

    expect(within(footer()).queryByRole('link', { name: 'Демо-админка' })).toBeNull();
    expect(headerLink(/Корзина/)).toBeVisible();
    expect(headerLink('Отзывы')).toBeVisible();
    home.unmount();

    renderApp({ config: configWith({ demoAdmin: false }), route: '/admin' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(within(footer()).queryByRole('link', { name: 'Демо-админка' })).toBeNull();
    expect(headerLink('Отзывы')).toBeVisible();
  });
});

describe('feature-flag dead links', () => {
  const cases: ReadonlyArray<{
    readonly name: string;
    readonly config: SiteConfig;
    readonly route: string;
    readonly forbidden: RegExp;
    readonly withCart?: boolean;
  }> = [
    {
      name: 'phone-only home',
      config: phoneOnly,
      route: '/',
      forbidden: /^\/(?:cart|checkout|payment|order|admin)(?:\/|$)/u,
    },
    {
      name: 'phone-only menu',
      config: phoneOnly,
      route: '/menu/sushi',
      forbidden: /^\/(?:cart|checkout|payment|order|admin)(?:\/|$)/u,
    },
    {
      name: 'reviews-off home',
      config: configWith({ reviews: false }),
      route: '/',
      forbidden: /^\/reviews(?:\/|$)/u,
    },
    {
      name: 'reviews-off about',
      config: configWith({ reviews: false }),
      route: '/about',
      forbidden: /^\/reviews(?:\/|$)/u,
    },
    {
      name: 'demo-admin-off home',
      config: configWith({ demoAdmin: false }),
      route: '/',
      forbidden: /^\/admin(?:\/|$)/u,
    },
    {
      name: 'online-payment-off cart',
      config: configWith({ onlinePayment: false }),
      route: '/cart',
      forbidden: /^\/payment(?:\/|$)/u,
      withCart: true,
    },
    {
      name: 'online-payment-off checkout',
      config: configWith({ onlinePayment: false }),
      route: '/checkout',
      forbidden: /^\/payment(?:\/|$)/u,
      withCart: true,
    },
  ];

  it.each(cases)('$name has no links to disabled screens', ({ config, route, forbidden, withCart }) => {
    if (withCart === true) {
      seedCart(2);
    }

    renderApp({ config, route });

    const hrefs = internalHrefs();
    expect(hrefs.length).toBeGreaterThan(0);

    for (const href of hrefs) {
      expect(href, `${route} links to a disabled screen`).not.toMatch(forbidden);
    }
  });
});
