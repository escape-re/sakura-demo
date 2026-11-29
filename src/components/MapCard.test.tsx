import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { presets } from '../config/site';
import {
  FakeMap,
  FakeMarker,
  FakeNavigationControl,
  FakePopup,
  maplibreMockModule,
  resetMaplibreMock,
  setWorkerUrl,
} from '../test/maplibre-mock';
import { renderApp } from '../test/render-app';

vi.mock('maplibre-gl', async () => maplibreMockModule());

const { brand } = presets.full;

async function renderInfoAndWaitForMap(): Promise<FakeMap> {
  renderApp({ route: '/info' });

  await waitFor(() => {
    expect(FakeMap.instances).toHaveLength(1);
  });

  return FakeMap.instances[0];
}

describe('MapCard', () => {
  beforeEach(() => {
    resetMaplibreMock();
  });

  it('creates the map on the OpenFreeMap style inside Kamyshin bounds and city zoom range', async () => {
    const map = await renderInfoAndWaitForMap();
    const options = map.options;

    expect(options.style).toBe('https://tiles.openfreemap.org/styles/liberty');
    expect(options.center).toEqual([45.3616032, 50.0911638]);
    expect(options.zoom).toBeGreaterThanOrEqual(13);
    expect(options.zoom).toBeLessThanOrEqual(18);
    expect(options.minZoom).toBe(13);
    expect(options.maxZoom).toBe(18);
    expect(options.scrollZoom).toBe(false);
    expect(options.attributionControl).toBe(false);

    const bounds = options.maxBounds as [[number, number], [number, number]];
    const [[west, south], [east, north]] = bounds;
    expect(west).toBeLessThan(45.3616032);
    expect(east).toBeGreaterThan(45.3616032);
    expect(south).toBeLessThan(50.0911638);
    expect(north).toBeGreaterThan(50.0911638);
    expect(east - west).toBeLessThan(0.5);
    expect(north - south).toBeLessThan(0.5);

    expect(FakeNavigationControl.instances).toHaveLength(1);
    expect(map.controls.map((entry) => entry.control)).toContain(FakeNavigationControl.instances[0]);
  });

  it('points MapLibre at the worker asset Vite emitted', async () => {
    await renderInfoAndWaitForMap();

    expect(setWorkerUrl).toHaveBeenCalledTimes(1);
    const workerUrl = setWorkerUrl.mock.calls[0][0];
    expect(typeof workerUrl).toBe('string');
    expect(workerUrl.length).toBeGreaterThan(0);
  });

  it('drops one accessible marker on the kitchen coordinates and binds the popup to it', async () => {
    await renderInfoAndWaitForMap();

    await waitFor(() => {
      expect(FakeMarker.instances).toHaveLength(1);
    });

    const marker = FakeMarker.instances[0];
    expect(marker.lngLat).toEqual([45.3616032, 50.0911638]);
    expect(marker.map).toBe(FakeMap.instances[0]);
    expect(marker.popup).toBe(FakePopup.instances[0]);
    expect(marker.element.getAttribute('aria-label')).toContain(brand.name);
  });

  it('shows the marker card with name, config address, hours and the Yandex route link', async () => {
    await renderInfoAndWaitForMap();

    await waitFor(() => {
      expect(FakePopup.instances).toHaveLength(1);
    });

    const popup = FakePopup.instances[0];
    expect(popup.lngLat).toEqual([45.3616032, 50.0911638]);

    const card = popup.content;
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain(brand.name);
    expect(card?.textContent).toContain(brand.address);
    expect(card?.textContent).toContain(`Часы работы: ${brand.hours}`);

    const route = card?.querySelector('a');
    expect(route?.textContent).toBe('Построить маршрут');
    expect(route?.getAttribute('href')).toBe(brand.mapUrl);
    expect(route?.getAttribute('target')).toBe('_blank');
    expect(route?.getAttribute('rel')).toBe('noreferrer');
  });

  it('keeps a labelled loading state until the map reports load', async () => {
    const map = await renderInfoAndWaitForMap();

    expect(screen.getByText('Карта загружается…')).toBeVisible();

    act(() => {
      map.trigger('load');
    });

    await waitFor(() => {
      expect(screen.queryByText('Карта загружается…')).toBeNull();
    });
    expect(screen.getByTestId('map-card')).toHaveAttribute('data-map-status', 'ready');
  });

  it('enables wheel zoom only after the first map click', async () => {
    const map = await renderInfoAndWaitForMap();

    expect(map.scrollZoom.enable).not.toHaveBeenCalled();

    act(() => {
      map.trigger('click');
    });

    expect(map.scrollZoom.enable).toHaveBeenCalledTimes(1);
  });

  it('never creates a map outside /info', () => {
    renderApp({ route: '/' });

    expect(FakeMap.instances).toHaveLength(0);
  });
});
