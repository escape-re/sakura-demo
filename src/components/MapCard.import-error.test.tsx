import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { presets } from '../config/site';
import { renderApp } from '../test/render-app';

vi.mock('maplibre-gl', () => {
  throw new Error('maplibre is unavailable');
});

const { brand } = presets.full;

describe('MapCard when the library cannot be imported', () => {
  it('shows the address block with hours and the route link instead of an empty map', async () => {
    renderApp({ route: '/info' });

    const fallback = await screen.findByTestId('map-fallback');
    expect(within(fallback).getByText('Карта не загрузилась')).toBeVisible();
    expect(within(fallback).getByText(brand.address)).toBeVisible();
    expect(within(fallback).getByText(new RegExp(brand.hours))).toBeVisible();

    const route = within(fallback).getByRole('link', { name: 'Построить маршрут' });
    expect(route).toHaveAttribute('href', brand.mapUrl);

    expect(screen.queryByTestId('map')).toBeNull();
    expect(document.querySelector('iframe')).toBeNull();
  });
});
