import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { presets } from '../config/site';
import { CATEGORY_PHOTOS, HERO_PHOTO } from '../menu';
import { renderApp } from '../test/render-app';

const full = presets.full;

const CATEGORY_BANNERS = [
  { id: 'sushi', label: 'Суши', photo: CATEGORY_PHOTOS.sushi },
  { id: 'rolls', label: 'Роллы', photo: CATEGORY_PHOTOS.rolls },
  { id: 'sets', label: 'Сеты', photo: CATEGORY_PHOTOS.sets },
] as const;

/** Finds the card by its accessible name: dish, weight/count and price. */
function menuCard(name: string): HTMLElement {
  return screen.getByRole('button', { name: new RegExp(`^${name}, `) });
}

describe('home photos', () => {
  it('loads the hero photo eagerly with high priority and explicit dimensions', () => {
    renderApp({ config: full, route: '/' });

    const hero = screen.getByRole('region', { name: 'Доставка роллов' });
    const image = within(hero).getByRole('img');

    expect(image).toHaveAttribute('src', HERO_PHOTO.src);
    expect(image).toHaveAttribute('srcset', HERO_PHOTO.srcSet);
    expect(image).toHaveAttribute('sizes', '100vw');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image).toHaveAttribute('width', '1200');
    expect(image).toHaveAttribute('height', '900');
    expect(image.getAttribute('alt')).toMatch(/нигири/u);
  });

  it('shows one lazy decorative banner per category section', () => {
    renderApp({ config: full, route: '/' });

    for (const { id, photo } of CATEGORY_BANNERS) {
      const section = document.getElementById(`menu-${id}`);
      const image = section?.querySelector('img') ?? null;

      expect(image, `missing banner in #menu-${id}`).not.toBeNull();
      expect(image).toHaveAttribute('src', photo.src);
      expect(image).toHaveAttribute('srcset', photo.srcSet);
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveAttribute('width', '1200');
      expect(image).toHaveAttribute('height', '900');
      // The section heading names the category, so the banner is decorative.
      expect(image).toHaveAttribute('alt', '');
    }
  });

  it('keeps exactly four images on the home page: hero and three banners', () => {
    renderApp({ config: full, route: '/' });

    expect(document.querySelectorAll('img')).toHaveLength(4);
  });
});

describe('menu photos', () => {
  it('renders the branded placeholder instead of a dish photo in every card', () => {
    renderApp({ config: full, route: '/' });

    const card = menuCard('Чука салат');

    expect(card.querySelector('img')).toBeNull();
    expect(within(card).getByText('Здесь ваше фото')).toBeVisible();
    expect(card).toHaveAccessibleName('Чука салат, 170 г, 250 ₽');
  });

  it('keeps the branded placeholder in the item dialog', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/' });

    await user.click(menuCard('Чука салат'));

    const dialog = screen.getByRole('dialog', { name: 'Чука салат' });

    expect(dialog.querySelector('img')).toBeNull();
    expect(within(dialog).getByText('Здесь ваше фото')).toBeVisible();
    expect(within(dialog).getByRole('heading', { name: 'Чука салат' })).toBeVisible();
  });
});
