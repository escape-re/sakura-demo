import { vi } from 'vitest';

/**
 * Test double for the lazily imported `maplibre-gl` module.
 *
 * jsdom has no WebGL, so the real library cannot start. These classes record
 * what `MapCard` does and let a test fire the map events the component
 * listens to, without ever touching a canvas.
 */
export type MapEventHandler = (event?: unknown) => void;

export class FakeMap {
  static instances: FakeMap[] = [];

  readonly options: Record<string, unknown>;
  readonly handlers = new Map<string, MapEventHandler[]>();
  readonly controls: Array<{ control: unknown; position: string | undefined }> = [];
  readonly scrollZoom = {
    enabled: false,
    enable: vi.fn(() => {
      this.scrollZoom.enabled = true;
    }),
    disable: vi.fn(() => {
      this.scrollZoom.enabled = false;
    }),
  };
  removed = false;

  constructor(options: Record<string, unknown>) {
    this.options = options;
    FakeMap.instances.push(this);
  }

  on(event: string, handler: MapEventHandler): this {
    const handlers = this.handlers.get(event) ?? [];
    handlers.push(handler);
    this.handlers.set(event, handlers);
    return this;
  }

  once(event: string, handler: MapEventHandler): this {
    const wrapped: MapEventHandler = (payload) => {
      this.off(event, wrapped);
      handler(payload);
    };
    return this.on(event, wrapped);
  }

  off(event: string, handler: MapEventHandler): this {
    const handlers = this.handlers.get(event) ?? [];
    this.handlers.set(
      event,
      handlers.filter((item) => item !== handler),
    );
    return this;
  }

  addControl(control: unknown, position?: string): this {
    this.controls.push({ control, position });
    return this;
  }

  remove(): void {
    this.removed = true;
  }

  trigger(event: string, payload?: unknown): void {
    for (const handler of [...(this.handlers.get(event) ?? [])]) {
      handler(payload);
    }
  }
}

export class FakeMarker {
  static instances: FakeMarker[] = [];

  readonly options: Record<string, unknown>;
  readonly element: HTMLButtonElement;
  lngLat: readonly [number, number] | null = null;
  popup: FakePopup | null = null;
  map: FakeMap | null = null;

  constructor(options: Record<string, unknown> = {}) {
    this.options = options;
    this.element = document.createElement('button');
    this.element.type = 'button';
    FakeMarker.instances.push(this);
  }

  setLngLat(lngLat: readonly [number, number]): this {
    this.lngLat = lngLat;
    return this;
  }

  setPopup(popup: FakePopup): this {
    this.popup = popup;
    return this;
  }

  addTo(map: FakeMap): this {
    this.map = map;
    return this;
  }

  getElement(): HTMLButtonElement {
    return this.element;
  }
}

export class FakePopup {
  static instances: FakePopup[] = [];

  readonly options: Record<string, unknown>;
  lngLat: readonly [number, number] | null = null;
  content: HTMLElement | null = null;

  constructor(options: Record<string, unknown> = {}) {
    this.options = options;
    FakePopup.instances.push(this);
  }

  setLngLat(lngLat: readonly [number, number]): this {
    this.lngLat = lngLat;
    return this;
  }

  setDOMContent(content: HTMLElement): this {
    this.content = content;
    return this;
  }
}

export const setWorkerUrl = vi.fn();

export class FakeNavigationControl {
  static instances: FakeNavigationControl[] = [];

  readonly options: Record<string, unknown>;

  constructor(options: Record<string, unknown> = {}) {
    this.options = options;
    FakeNavigationControl.instances.push(this);
  }
}

export function resetMaplibreMock(): void {
  setWorkerUrl.mockClear();
  FakeMap.instances.length = 0;
  FakeMarker.instances.length = 0;
  FakePopup.instances.length = 0;
  FakeNavigationControl.instances.length = 0;
}

/** Mock module shape returned by `vi.mock('maplibre-gl', ...)` factories. */
export function maplibreMockModule(): {
  Map: typeof FakeMap;
  Marker: typeof FakeMarker;
  Popup: typeof FakePopup;
  NavigationControl: typeof FakeNavigationControl;
  setWorkerUrl: typeof setWorkerUrl;
} {
  return {
    Map: FakeMap,
    Marker: FakeMarker,
    Popup: FakePopup,
    NavigationControl: FakeNavigationControl,
    setWorkerUrl,
  };
}
