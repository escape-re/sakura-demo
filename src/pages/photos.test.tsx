import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { presets } from '../config/site';
import {
  CATEGORY_PHOTOS,
  HERO_PHOTO,
  SUBCATEGORY_PHOTOS,
  resolveMenuItemPhoto,
} from '../menu';
import { renderApp } from '../test/render-app';

const full = presets.full;

/** Finds the card button by its add control, ignoring look-alike dish names. */
function menuCard(name: string): HTMLElement {
  const addButton = screen.queryByRole('button', { name: `Добавить «${name}» в корзину` });
  const card = addButton
    ?.closest('div')
    ?.querySelector<HTMLElement>('button[aria-haspopup="dialog"]');

  if (card === undefined || card === null) {
    throw new Error(`Menu card not found: ${name}`);
  }

  return card;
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

  it('shows a lazy photo on each of the three category tiles', () => {
    renderApp({ config: full, route: '/' });

    const categories = screen.getByRole('navigation', { name: 'Категории меню' });
    const expected = [
      ['Суши', CATEGORY_PHOTOS.sushi],
      ['Роллы', CATEGORY_PHOTOS.rolls],
      ['Сеты', CATEGORY_PHOTOS.sets],
    ] as const;

    for (const [label, photo] of expected) {
      const link = within(categories).getByRole('link', { name: new RegExp(label) });
      const image = within(link).getByRole('img');

      expect(image).toHaveAttribute('src', photo.src);
      expect(image).toHaveAttribute('srcset', photo.srcSet);
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveAttribute('width', '1200');
      expect(image).toHaveAttribute('height', '900');
      expect(image.getAttribute('alt')).not.toMatch(/фото/iu);
    }
  });
});

describe('menu photos', () => {
  it('adds four visual subcategory tiles on the rolls root and keeps the chips', () => {
    renderApp({ config: full, route: '/menu/rolls' });

    const tiles = screen.getByRole('navigation', { name: 'Плитки подкатегорий роллов' });
    const expected = [
      ['klassicheskie', 'Классические', SUBCATEGORY_PHOTOS.klassicheskie],
      ['slozhnye', 'Сложные', SUBCATEGORY_PHOTOS.slozhnye],
      ['zharenye', 'Жареные', SUBCATEGORY_PHOTOS.zharenye],
      ['zapechenye', 'Запечённые', SUBCATEGORY_PHOTOS.zapechenye],
    ] as const;

    for (const [id, label, photo] of expected) {
      const link = within(tiles).getByRole('link', { name: new RegExp(label) });
      const image = within(link).getByRole('img');

      expect(link).toHaveAttribute('href', `/menu/rolls/${id}`);
      expect(image).toHaveAttribute('src', photo.src);
      expect(image).toHaveAttribute('srcset', photo.srcSet);
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveAttribute('width', '1200');
      expect(image).toHaveAttribute('height', '900');
    }

    expect(screen.getByRole('navigation', { name: 'Подкатегории роллов' })).toBeVisible();
  });

  it('does not show subcategory tiles inside a subcategory route', () => {
    renderApp({ config: full, route: '/menu/rolls/slozhnye' });

    expect(
      screen.queryByRole('navigation', { name: 'Плитки подкатегорий роллов' }),
    ).toBeNull();
  });

  it('renders a decorative item thumbnail in the card with srcSet, lazy loading and dimensions', () => {
    renderApp({ config: full, route: '/menu/sushi' });

    const card = menuCard('Чука салат');
    const image = card.querySelector('img');
    const photo = resolveMenuItemPhoto({ id: 'sushi-chuka-salat' });

    expect(photo).not.toBeNull();
    expect(image).not.toBeNull();
    expect(image).toHaveAttribute('src', photo?.src);
    expect(image).toHaveAttribute('srcset', photo?.srcSet);
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('width', '1200');
    expect(image).toHaveAttribute('height', '900');
    // The card already names the dish; the thumbnail must not repeat it in the
    // accessible name, so it is decorative.
    expect(image).toHaveAttribute('alt', '');
    expect(image?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(within(card).queryByRole('img')).toBeNull();
  });

  it('keeps the branded placeholder for an item without a photo', () => {
    renderApp({ config: full, route: '/menu/sushi' });

    const card = menuCard('Спайси');

    expect(resolveMenuItemPhoto({ id: 'sushi-spaysi' })).toBeNull();
    expect(card.querySelector('img')).toBeNull();
    expect(card.querySelector('.item-visual')).not.toBeNull();
  });

  it('shows the photo in the item dialog', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/rolls/slozhnye' });

    await user.click(menuCard('Филадельфия'));

    const dialog = screen.getByRole('dialog', { name: 'Филадельфия' });
    const image = within(dialog).getByRole('img');

    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('srcset', expect.stringContaining('600w'));
    expect(image).toHaveAttribute('width', '1200');
    expect(image).toHaveAttribute('height', '900');
    expect(image.getAttribute('alt')).toMatch(/лосос/u);
  });

  it('keeps the branded placeholder in the dialog for an item without a photo', async () => {
    const user = userEvent.setup();
    renderApp({ config: full, route: '/menu/sushi' });

    await user.click(menuCard('Спайси'));

    const dialog = screen.getByRole('dialog', { name: 'Спайси' });

    expect(dialog.querySelector('img')).toBeNull();
    expect(dialog.querySelector('.item-visual')).not.toBeNull();
  });
});
