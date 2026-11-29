import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConfigErrorScreen } from '../app/ConfigErrorScreen';
import { DEMO_STRIP_TEXT, FOOTER_DEMO_NOTE } from '../app/copy';
import { RootErrorBoundary } from '../app/RootErrorBoundary';
import { type SiteConfig, presets } from '../config/site';
import { renderApp } from '../test/render-app';

const brand = presets.full.brand;
const firstPhone = brand.phones[0];

const shellRoutes = [
  '/',
  '/menu/sushi',
  '/menu/rolls',
  '/menu/rolls/klassicheskie',
  '/menu/sets',
  '/cart',
  '/checkout',
  '/payment',
  '/order/D-1042',
  '/reviews',
  '/info',
  '/privacy',
  '/admin',
];

function expectShell(): void {
  const strip = screen.getByText(DEMO_STRIP_TEXT);
  expect(strip).toBeVisible();
  expect(strip.textContent).not.toMatch(/не официальный сайт/);
  expect(screen.getByRole('banner')).toBeVisible();
  expect(screen.getByRole('main')).toBeVisible();
  expect(screen.getByRole('contentinfo')).toBeVisible();
  expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
}

describe('app shell', () => {
  it.each(shellRoutes)('renders the demo strip, header, main and footer on %s', (route) => {
    renderApp({ route });

    expectShell();
  });

  it('shows the demo strip on the 404 route', () => {
    renderApp({ route: '/unknown' });

    expectShell();
  });

  it('has exactly one level-one heading on every route', () => {
    for (const route of [...shellRoutes, '/unknown']) {
      const view = renderApp({ route });

      expect(screen.getAllByRole('heading', { level: 1 }), route).toHaveLength(1);
      view.unmount();
    }
  });

  it('moves focus to the main landmark from the skip link', async () => {
    const user = userEvent.setup();
    renderApp({ route: '/' });

    await user.tab();

    const skipLink = screen.getByRole('link', { name: 'Перейти к содержимому' });
    expect(skipLink).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('exposes the brand wordmark and navigation placeholders in the header', () => {
    renderApp();

    const header = screen.getByRole('banner');
    const home = within(header).getByRole('link', { name: brand.name });

    expect(home).toHaveAttribute('href', '/');

    const nav = within(header).getByRole('navigation', { name: 'Основная навигация' });
    expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Меню',
      'Отзывы',
      'О нас',
    ]);
    expect(within(header).getByRole('link', { name: 'Меню' })).toHaveAttribute('href', '/#menu');
    expect(within(header).getByRole('link', { name: 'Отзывы' })).toHaveAttribute('href', '/reviews');
    expect(within(header).getByRole('link', { name: 'О нас' })).toHaveAttribute('href', '/info');
    expect(within(header).queryByRole('link', { name: 'Контакты' })).toBeNull();
    expect(within(header).getByRole('link', { name: 'Позвонить' })).toHaveAttribute(
      'href',
      `tel:${firstPhone.tel}`,
    );
    expect(within(header).getByRole('link', { name: /Корзина/ })).toHaveAttribute('href', '/cart');
    expect(within(header).queryByRole('link', { name: /демо-админ/i })).toBeNull();
  });

  it('renders the demo note, brand contacts and the policy link in the footer', () => {
    renderApp();

    const footer = screen.getByRole('contentinfo');

    expect(within(footer).getByText(FOOTER_DEMO_NOTE)).toBeVisible();
    expect(within(footer).getByText(brand.address)).toBeVisible();
    expect(within(footer).getByText(brand.hours)).toBeVisible();
    expect(within(footer).getByRole('link', { name: /политик/i })).toHaveAttribute('href', '/privacy');
    expect(within(footer).queryByText(/27\.11\.2026/)).toBeNull();
    expect(within(footer).queryByRole('link', { name: 'Адрес на карте' })).toBeNull();

    for (const phone of brand.phones) {
      expect(within(footer).getByRole('link', { name: phone.label })).toHaveAttribute(
        'href',
        `tel:${phone.tel}`,
      );
    }
  });

  it('shows the demo admin link in the footer only when the flag is on', () => {
    renderApp({ config: presets.full });

    const adminLink = within(screen.getByRole('contentinfo')).getByRole('link', {
      name: 'Демо-админка',
    });

    expect(adminLink).toHaveAttribute('href', '/admin');
  });

  it('hides the demo admin link and the reviews navigation when the flags are off', () => {
    const config: SiteConfig = {
      ...presets.full,
      features: { ...presets.full.features, reviews: false, demoAdmin: false },
    };

    renderApp({ config });

    const footer = screen.getByRole('contentinfo');
    const header = screen.getByRole('banner');

    expect(within(footer).queryByRole('link', { name: /демо-админ/i })).toBeNull();
    expect(within(header).queryByRole('link', { name: 'Отзывы' })).toBeNull();
  });
});

describe('app routing', () => {
  const MENU_REDIRECTS = [
    { route: '/menu', hash: '#menu', level: 2, heading: 'Меню' },
    { route: '/menu/sushi', hash: '#menu-sushi', level: 3, heading: 'Суши' },
    { route: '/menu/rolls', hash: '#menu-rolls', level: 3, heading: 'Роллы' },
    { route: '/menu/sets', hash: '#menu-sets', level: 3, heading: 'Сеты' },
    {
      route: '/menu/rolls/klassicheskie',
      hash: '#menu-rolls-klassicheskie',
      level: 4,
      heading: 'Классические',
    },
    {
      route: '/menu/rolls/slozhnye',
      hash: '#menu-rolls-slozhnye',
      level: 4,
      heading: 'Сложные',
    },
    {
      route: '/menu/rolls/zharenye',
      hash: '#menu-rolls-zharenye',
      level: 4,
      heading: 'Жареные',
    },
    {
      route: '/menu/rolls/zapechenye',
      hash: '#menu-rolls-zapechenye',
      level: 4,
      heading: 'Запечённые',
    },
    { route: '/menu/unknown', hash: '#menu', level: 2, heading: 'Меню' },
    { route: '/menu/sushi/klassicheskie', hash: '#menu', level: 2, heading: 'Меню' },
    { route: '/menu/sets/zharenye', hash: '#menu', level: 2, heading: 'Меню' },
    { route: '/menu/rolls/unknown', hash: '#menu', level: 2, heading: 'Меню' },
  ] as const;

  it.each(MENU_REDIRECTS)(
    'redirects $route to /$hash, focuses the section and sets the home title',
    async ({ route, hash, level, heading }) => {
      const locations: Array<{ pathname: string; hash: string }> = [];
      renderApp({
        config: presets.full,
        route,
        onLocation: (location) => locations.push(location),
      });

      await waitFor(() => expect(locations.at(-1)).toEqual({ pathname: '/', hash }));

      const target = screen.getByRole('heading', { level, name: heading });
      await waitFor(() => expect(target).toHaveFocus());
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
      expect(document.title).toBe(`${brand.name} — Главная`);
    },
  );

  it('replaces the menu URL so Back does not return to a redirect', async () => {
    const types: string[] = [];
    renderApp({ route: '/menu/sushi', onNavigationType: (type) => types.push(type) });

    await waitFor(() => expect(types.at(-1)).toBe('REPLACE'));
  });

  it.each(['/about', '/contacts'])(
    'redirects %s to /info and focuses the combined page heading',
    async (route) => {
      const locations: Array<{ pathname: string; hash: string }> = [];
      const types: string[] = [];
      renderApp({
        route,
        onLocation: (location) => locations.push(location),
        onNavigationType: (type) => types.push(type),
      });

      await waitFor(() => expect(locations.at(-1)).toEqual({ pathname: '/info', hash: '' }));
      expect(types.at(-1)).toBe('REPLACE');

      const heading = await screen.findByRole('heading', { level: 1, name: 'О нас и контакты' });
      await waitFor(() => expect(heading).toHaveFocus());
      expect(document.title).toBe(`${brand.name} — О нас и контакты`);
    },
  );

  it.each(['/cart', '/checkout', '/payment', '/order/D-1042'])(
    'redirects %s to the home page in phone-only mode',
    async (route) => {
      renderApp({ config: presets['phone-only'], route });

      expect(await screen.findByRole('heading', { level: 1, name: 'Доставка роллов' })).toBeVisible();
    },
  );

  it('returns 404 for reviews when the reviews flag is off', () => {
    const config: SiteConfig = {
      ...presets.full,
      features: { ...presets.full.features, reviews: false },
    };

    renderApp({ config, route: '/reviews' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Отзывы' })).toBeNull();
  });

  it('returns 404 for the demo admin when the flag is off', () => {
    renderApp({ config: presets['phone-only'], route: '/admin' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
  });

  it('renders a helpful 404 page with ways back', () => {
    renderApp({ route: '/no-such-page' });

    expect(screen.getByRole('heading', { level: 1, name: 'Страница не найдена' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'В меню' })).toHaveAttribute('href', '/menu');
    expect(screen.getByText(DEMO_STRIP_TEXT)).toBeVisible();
  });

  it('opens a deep link with a hash at the linked section and focuses its heading', () => {
    renderApp({ route: '/privacy#photo-credits' });

    const heading = screen.getByRole('heading', { level: 2, name: 'Атрибуции фотографий' });

    expect(heading).toHaveFocus();
    expect(vi.mocked(Element.prototype.scrollIntoView)).toHaveBeenCalled();

    const credits = document.getElementById('photo-credits');
    expect(credits).not.toBeNull();
    expect(credits).toContainElement(heading);
  });

  it('reaches the photo credits from the footer link and focuses the section heading', async () => {
    const user = userEvent.setup();
    renderApp({ route: '/' });

    await user.click(
      within(screen.getByRole('contentinfo')).getByRole('link', {
        name: 'Атрибуции фотографий',
      }),
    );

    const heading = await screen.findByRole('heading', { level: 2, name: 'Атрибуции фотографий' });

    await waitFor(() => expect(heading).toHaveFocus());
    expect(document.title).toBe(`${brand.name} — Политика конфиденциальности`);
    expect(vi.mocked(Element.prototype.scrollIntoView)).toHaveBeenCalled();
  });

  it('updates the title, scrolls to top and focuses the heading on navigation', async () => {
    const user = userEvent.setup();
    renderApp({ route: '/' });

    expect(document.title).toBe(`${brand.name} — Главная`);

    await user.click(within(screen.getByRole('banner')).getByRole('link', { name: 'О нас' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'О нас и контакты' });
    await waitFor(() => expect(document.title).toBe(`${brand.name} — О нас и контакты`));

    expect(heading).toHaveFocus();
    expect(vi.mocked(window.scrollTo)).toHaveBeenCalledWith(0, 0);
  });
});

describe('failure screens', () => {
  it('shows a configuration error screen with readable issues', () => {
    render(<ConfigErrorScreen issues={['Не заполнено название бренда (brand.name).']} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ошибка конфигурации демо' })).toBeVisible();
    expect(screen.getByText(/название бренда/)).toBeVisible();
    expect(screen.getByText(DEMO_STRIP_TEXT)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Перезагрузить страницу' })).toBeVisible();
  });

  it('shows a reload screen instead of a blank page when rendering fails', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    function Broken(): never {
      throw new Error('render failed');
    }

    render(
      <RootErrorBoundary>
        <Broken />
      </RootErrorBoundary>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Не удалось отобразить страницу' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Перезагрузить страницу' })).toBeVisible();

    consoleError.mockRestore();
  });
});
