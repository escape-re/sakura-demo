/**
 * Yandex Metrika adapter.
 *
 * The counter id is a config value, not a secret. With an empty (or malformed)
 * id nothing is loaded: no tag script, no requests, no cookies, and every call
 * below returns before touching the counter. With an id, the tag is inserted
 * exactly once and all calls go through `window.ym`; the counter queue accepts
 * calls before the tag finishes loading, so a blocked or failed script cannot
 * break the demo.
 */

import type { SiteConfig } from '../config/site';
import type {
  AnalyticsEventName,
  AnalyticsEventParams,
  PageViewParams,
} from './events';

export type * from './events';

/** Where the Metrika tag is loaded from. */
export const METRIKA_TAG_URL = 'https://mc.yandex.ru/metrika/tag.js';

/** Marks the script this module owns, so a remount cannot load it twice. */
export const METRIKA_SCRIPT_DATA_ATTRIBUTE = 'data-sakura-metrika-id';

/** Minimal shape of the counter API installed by the Metrika tag. */
export interface MetrikaFunction {
  (...args: unknown[]): void;
  /** Calls made before the tag loads are kept here by the official snippet. */
  a?: unknown[][];
  /** Snippet timestamp, kept for compatibility with the tag loader. */
  l?: number;
}

declare global {
  interface Window {
    ym?: MetrikaFunction;
  }
}

function normalizeCounterId(value: string): string | null {
  const id = value.trim();

  return /^\d+$/u.test(id) ? id : null;
}

function findCounterScript(id: string): HTMLScriptElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  return Array.from(
    document.querySelectorAll<HTMLScriptElement>(`script[${METRIKA_SCRIPT_DATA_ATTRIBUTE}]`),
  ).find((script) => script.getAttribute(METRIKA_SCRIPT_DATA_ATTRIBUTE) === id) ?? null;
}

/** Id of the counter whose tag is present, or `null` when analytics is off. */
function activeCounterId(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const script = document.querySelector<HTMLScriptElement>(
    `script[${METRIKA_SCRIPT_DATA_ATTRIBUTE}]`,
  );
  const id = script?.getAttribute(METRIKA_SCRIPT_DATA_ATTRIBUTE) ?? null;

  return id !== null && id !== '' ? id : null;
}

/** Installs the official queue stub unless the real tag (or a test stub) is present. */
function ensureCounterQueue(win: Window): MetrikaFunction {
  const existing = win.ym;

  if (typeof existing === 'function') {
    return existing;
  }

  const queue: unknown[][] = [];
  const ym: MetrikaFunction = (...args: unknown[]) => {
    queue.push(args);
  };
  ym.a = queue;
  ym.l = Date.now();
  win.ym = ym;

  return ym;
}

function safeCall(ym: MetrikaFunction, ...args: unknown[]): void {
  try {
    ym(...args);
  } catch {
    // A blocked or broken third-party counter must never break the demo.
  }
}

/**
 * Loads and initializes the counter for a configured id. Idempotent: repeated
 * calls (React StrictMode, remounts) keep a single script and a single init.
 */
export function initAnalytics(config: Pick<SiteConfig, 'metrikaId'>): void {
  const counterId = normalizeCounterId(config.metrikaId);

  if (counterId === null || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (findCounterScript(counterId) !== null) {
    return;
  }

  const ym = ensureCounterQueue(window);

  try {
    const script = document.createElement('script');
    script.async = true;
    script.src = `${METRIKA_TAG_URL}?id=${counterId}`;
    script.setAttribute(METRIKA_SCRIPT_DATA_ATTRIBUTE, counterId);
    document.head.appendChild(script);
  } catch {
    // The tag is optional; a CSP or blocked head must not break the page.
  }

  safeCall(ym, counterId, 'init', {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
  });
}

/** Sends one page view through the counter API. */
export function trackPageView(path: string): void {
  const counterId = activeCounterId();
  const ym = typeof window === 'undefined' ? undefined : window.ym;

  if (counterId === null || typeof ym !== 'function') {
    return;
  }

  const title = typeof document === 'undefined' ? '' : document.title;
  safeCall(ym, counterId, 'hit', path, { title });
}

/** Sends one goal through the counter API. */
export function trackEvent<Name extends AnalyticsEventName>(
  name: Name,
  params: AnalyticsEventParams[Name],
): void {
  if (name === 'page_view') {
    trackPageView((params as PageViewParams).path);

    return;
  }

  const counterId = activeCounterId();
  const ym = typeof window === 'undefined' ? undefined : window.ym;

  if (counterId === null || typeof ym !== 'function') {
    return;
  }

  safeCall(ym, counterId, 'reachGoal', name, params);
}
