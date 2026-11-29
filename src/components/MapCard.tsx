import { useEffect, useRef, useState } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
// Vite emits the bundled worker as an asset; without this URL MapLibre guesses
// `./maplibre-gl-worker.mjs` next to the chunk and the worker fails to load.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

import type { SiteConfig } from '../config/site';
import { MapLink } from './MapLink';

/**
 * MapLibre GL + OpenFreeMap instead of an embedded Yandex map: no API key, no
 * ads and no resale licence (ADR-0004 in docs/adr/, written by ticket #23).
 */
const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

/** The kitchen pin from the spec: OSM has building 52A in the 5th microdistrict here. */
const KITCHEN_COORDINATES: [number, number] = [45.3616032, 50.0911638];

/** Kamyshin with a small margin; one kitchen does not justify panning further. */
const KAMYSHIN_BOUNDS: [[number, number], [number, number]] = [
  [45.3, 50.05],
  [45.43, 50.13],
];

const MAP_ZOOM = 14;
const MAP_MIN_ZOOM = 13;
const MAP_MAX_ZOOM = 18;
const MAP_TIMEOUT_MS = 8_000;

type MapStatus = 'loading' | 'ready' | 'fallback';

interface MapCardProps {
  readonly config: SiteConfig;
}

/** DOM used as the marker popup: plain text nodes, so config values stay inert. */
function createMarkerCard(config: SiteConfig): HTMLElement {
  const card = document.createElement('div');
  card.className = 'space-y-1';

  const name = document.createElement('p');
  name.className = 'font-display text-base font-semibold text-ink';
  name.textContent = config.brand.name;

  const address = document.createElement('p');
  address.className = 'text-sm leading-snug text-ink';
  address.textContent = config.brand.address;

  const hours = document.createElement('p');
  hours.className = 'text-sm leading-snug text-ink/70';
  hours.textContent = `Часы работы: ${config.brand.hours}`;

  const route = document.createElement('a');
  route.className =
    'mt-2 inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline';
  route.href = config.brand.mapUrl;
  route.target = '_blank';
  route.rel = 'noreferrer';
  route.textContent = 'Построить маршрут';

  card.append(name, address, hours, route);
  return card;
}

/**
 * Interactive map of the kitchen with an explicit fallback.
 *
 * The library is imported inside the effect, so only `/info` downloads it and
 * the home page never touches the tile server. Any import, tile or style error
 * and an eight second timeout replace the map with the address block, so the
 * visitor never sees an empty rectangle.
 */
export function MapCard({ config }: MapCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<MapStatus>('loading');

  useEffect(() => {
    const container = containerRef.current;

    if (container === null) {
      return;
    }

    let cancelled = false;
    let map: MapLibreMap | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const fail = (): void => {
      if (cancelled) {
        return;
      }

      cancelled = true;
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      map?.remove();
      map = null;
      setStatus('fallback');
    };

    timer = setTimeout(fail, MAP_TIMEOUT_MS);

    void (async () => {
      try {
        const maplibregl = await import('maplibre-gl');

        if (cancelled) {
          return;
        }

        await import('maplibre-gl/dist/maplibre-gl.css');

        if (cancelled) {
          return;
        }

        maplibregl.setWorkerUrl(maplibreWorkerUrl);

        map = new maplibregl.Map({
          container,
          style: MAP_STYLE_URL,
          center: KITCHEN_COORDINATES,
          zoom: MAP_ZOOM,
          minZoom: MAP_MIN_ZOOM,
          maxZoom: MAP_MAX_ZOOM,
          maxBounds: KAMYSHIN_BOUNDS,
          scrollZoom: false,
          attributionControl: false,
        });

        map.on('load', () => {
          if (cancelled) {
            return;
          }

          if (timer !== undefined) {
            clearTimeout(timer);
          }
          setStatus('ready');
        });

        // A failed style or tile request must not leave a grey map behind.
        map.on('error', fail);

        // Wheel zoom is opt-in: the page keeps its own scroll until a map click.
        map.once('click', () => {
          map?.scrollZoom.enable();
        });

        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

        const popup = new maplibregl.Popup({
          offset: 24,
          closeButton: true,
          maxWidth: '260px',
        })
          .setLngLat(KITCHEN_COORDINATES)
          .setDOMContent(createMarkerCard(config));

        const marker = new maplibregl.Marker()
          .setLngLat(KITCHEN_COORDINATES)
          .setPopup(popup)
          .addTo(map);

        marker.getElement().setAttribute('aria-label', `${config.brand.name} на карте`);
      } catch {
        fail();
      }
    })();

    return () => {
      cancelled = true;
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      map?.remove();
    };
  }, [config]);

  return (
    <div
      data-testid="map-card"
      data-map-status={status}
      className="overflow-hidden rounded-2xl border border-ink/10 bg-paper-raised"
    >
      {status === 'fallback' ? (
        <div data-testid="map-fallback" className="p-5">
          <p className="text-xs font-semibold tracking-wide text-vermilion-ink uppercase">
            Карта не загрузилась
          </p>
          <p className="mt-2 font-display text-lg font-semibold leading-tight text-ink">
            {config.brand.name}
          </p>
          <p className="mt-1 text-base leading-relaxed text-ink">{config.brand.address}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink/70">
            Часы работы: {config.brand.hours}
          </p>
          <p className="mt-3">
            <MapLink config={config} label="Построить маршрут" />
          </p>
          <p className="mt-3 text-xs leading-relaxed text-ink/70">
            Проверьте соединение и обновите страницу — карта загрузится снова. Адрес и часы
            работают и без неё.
          </p>
        </div>
      ) : (
        <div className="relative">
          <div ref={containerRef} data-testid="map" className="h-72 w-full sm:h-96" />
          {status === 'loading' ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-paper-raised/90">
              <p className="text-sm font-medium text-ink/70">Карта загружается…</p>
            </div>
          ) : null}
        </div>
      )}
      <p className="border-t border-ink/10 px-5 py-3 text-xs leading-relaxed text-ink/70">
        Карта:{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-vermilion-ink underline underline-offset-2 hover:text-ink"
        >
          © OpenStreetMap contributors
        </a>{' '}
        ·{' '}
        <a
          href="https://openfreemap.org"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-vermilion-ink underline underline-offset-2 hover:text-ink"
        >
          OpenFreeMap
        </a>
      </p>
    </div>
  );
}
