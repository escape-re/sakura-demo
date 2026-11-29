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
const MAP_TIMEOUT_MS = 8_000;

describe('MapCard when the map never reports load', () => {
  beforeEach(() => {
    resetMaplibreMock();
  });

  it('falls back after eight seconds without a load event', async () => {
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');

    renderApp({ route: '/info' });

    await waitFor(() => {
      expect(FakeMap.instances).toHaveLength(1);
    });

    const timeoutCall = timeoutSpy.mock.calls.find(
      ([handler, delay]) => typeof handler === 'function' && delay === MAP_TIMEOUT_MS,
    );
    expect(timeoutCall, 'MapCard must schedule an 8 second fallback').toBeDefined();
    expect(screen.queryByTestId('map-fallback')).toBeNull();

    act(() => {
      (timeoutCall?.[0] as () => void)();
    });

    const fallback = await screen.findByTestId('map-fallback');
    expect(within(fallback).getByText(brand.address)).toBeVisible();
    expect(within(fallback).getByText(new RegExp(brand.hours))).toBeVisible();
    expect(within(fallback).getByRole('link', { name: 'Построить маршрут' })).toHaveAttribute(
      'href',
      brand.mapUrl,
    );
    expect(FakeMap.instances[0].removed).toBe(true);
    expect(screen.queryByTestId('map')).toBeNull();
  });
});
