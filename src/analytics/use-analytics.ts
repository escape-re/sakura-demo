import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

import type { SiteConfig } from '../config/site';
import { initAnalytics, trackEvent, trackPageView } from './index';

const TEL_LINK_SELECTOR = 'a[href^="tel:"]';

function isElement(target: EventTarget | null): target is Element {
  return target instanceof Element;
}

/**
 * Boots the counter, reports every route change (including the first render)
 * and tracks clicks on any `tel:` link. Mounted once at the app root, inside
 * the router, so it sees the same pathname as the rendered screen.
 *
 * Initialization runs in a layout effect: it finishes before any screen's
 * passive effect can emit `begin_checkout`, keeping the counter API ready.
 */
export function useAnalytics(config: SiteConfig): void {
  const { pathname } = useLocation();
  const lastTrackedPath = useRef<string | null>(null);

  useLayoutEffect(() => {
    initAnalytics(config);
  }, [config]);

  useEffect(() => {
    if (lastTrackedPath.current === pathname) {
      return;
    }
    lastTrackedPath.current = pathname;
    trackPageView(pathname);
  }, [pathname]);

  useEffect(() => {
    function handleClick(event: MouseEvent): void {
      if (isElement(event.target) && event.target.closest(TEL_LINK_SELECTOR) !== null) {
        trackEvent('phone_click', {});
      }
    }

    // Capture phase: the item dialog stops the click at its panel, so a bubble
    // listener would miss the call action rendered in the phone-only mode.
    document.addEventListener('click', handleClick, true);

    return () => {
      document.removeEventListener('click', handleClick, true);
    };
  }, []);
}
