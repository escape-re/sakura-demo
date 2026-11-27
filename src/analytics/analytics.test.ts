import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SiteConfig } from '../config/site';
import { initAnalytics, trackEvent, trackPageView } from './index';

const enabled: Pick<SiteConfig, 'metrikaId'> = { metrikaId: '12345678' };
const disabled: Pick<SiteConfig, 'metrikaId'> = { metrikaId: '' };

/** Test double for the counter API the tag normally installs. */
function stubYm(): { readonly calls: unknown[][] } {
  const calls: unknown[][] = [];

  window.ym = (...args: unknown[]) => {
    calls.push(args);
  };

  return { calls };
}

function scriptTags(): HTMLScriptElement[] {
  return Array.from(
    document.querySelectorAll<HTMLScriptElement>('script[data-sakura-metrika-id]'),
  );
}

function callsOf(calls: readonly unknown[][], kind: string): readonly unknown[][] {
  return calls.filter((call) => call[1] === kind);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('analytics without a counter id', () => {
  it('loads no tag, calls no counter, touches no network and creates no cookie', () => {
    const { calls } = stubYm();
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const cookiesBefore = document.cookie;

    initAnalytics(disabled);
    trackPageView('/menu/sushi');
    trackEvent('add_to_cart', { itemId: 'chuka-salad', quantity: 2 });
    trackEvent('phone_click', {});

    expect(scriptTags()).toEqual([]);
    expect(calls).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookiesBefore);
  });

  it('silently ignores a blank or malformed id', () => {
    const { calls } = stubYm();

    initAnalytics({ metrikaId: '   ' });
    initAnalytics({ metrikaId: 'not-a-number' });
    trackPageView('/');

    expect(scriptTags()).toEqual([]);
    expect(calls).toEqual([]);
  });
});

describe('analytics with a counter id', () => {
  it('inserts the tag and initializes the counter exactly once', () => {
    const { calls } = stubYm();
    const appendSpy = vi.spyOn(document.head, 'appendChild');

    initAnalytics(enabled);
    initAnalytics(enabled);

    const scripts = scriptTags();
    expect(appendSpy).toHaveBeenCalledTimes(1);
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.src).toBe('https://mc.yandex.ru/metrika/tag.js?id=12345678');
    expect(scripts[0]?.async).toBe(true);
    expect(callsOf(calls, 'init')).toHaveLength(1);
    expect(callsOf(calls, 'init')[0]?.slice(0, 2)).toEqual(['12345678', 'init']);
  });

  it('sends a hit on a page view and a reach goal on an event', () => {
    const { calls } = stubYm();

    initAnalytics(enabled);
    trackPageView('/menu/sushi');
    trackEvent('add_to_cart', { itemId: 'chuka-salad', quantity: 2 });

    expect(callsOf(calls, 'hit')).toEqual([
      ['12345678', 'hit', '/menu/sushi', { title: expect.any(String) }],
    ]);
    expect(callsOf(calls, 'reachGoal')).toEqual([
      ['12345678', 'reachGoal', 'add_to_cart', { itemId: 'chuka-salad', quantity: 2 }],
    ]);
  });

  it('keeps queueing calls when the tag never loads and never throws', () => {
    initAnalytics(enabled);

    expect(window.ym).toBeTypeOf('function');
    expect(() => {
      trackPageView('/about');
      trackEvent('phone_click', {});
    }).not.toThrow();

    const queued = window.ym?.a ?? [];
    expect(queued.map((args) => args[1])).toEqual(['init', 'hit', 'reachGoal']);
  });

  it('never calls fetch or XHR itself', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
    stubYm();

    initAnalytics(enabled);
    trackPageView('/');
    trackEvent('order_created', {
      orderNumber: 'D-1042',
      paymentMethod: 'cash',
      fulfillment: 'delivery',
    });

    expect(scriptTags()).toHaveLength(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('survives a counter that throws', () => {
    window.ym = () => {
      throw new Error('counter is blocked');
    };

    expect(() => {
      initAnalytics(enabled);
      trackPageView('/');
      trackEvent('phone_click', {});
    }).not.toThrow();
  });
});
