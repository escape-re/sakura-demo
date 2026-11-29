import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { presets } from '../config/site';
import {
  FakeMap,
  maplibreMockModule,
  resetMaplibreMock,
} from '../test/maplibre-mock';
import { renderApp } from '../test/render-app';

vi.mock('maplibre-gl', async () => maplibreMockModule());

const { brand } = presets.full;

describe('MapCard when the tiles fail', () => {
  beforeEach(() => {
    resetMaplibreMock();
  });

  it('replaces the map with the address block and disposes the map instance', async () => {
    renderApp({ route: '/info' });

    await waitFor(() => {
      expect(FakeMap.instances).toHaveLength(1);
    });

    const map = FakeMap.instances[0];

    act(() => {
      map.trigger('error', new Error('tile request failed'));
    });

    const fallback = await screen.findByTestId('map-fallback');
    expect(within(fallback).getByText('Карта не загрузилась')).toBeVisible();
    expect(within(fallback).getByText(brand.address)).toBeVisible();
    expect(within(fallback).getByRole('link', { name: 'Построить маршрут' })).toHaveAttribute(
      'href',
      brand.mapUrl,
    );
    expect(map.removed).toBe(true);
    expect(screen.queryByTestId('map')).toBeNull();
  });
});
