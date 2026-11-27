import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const MAIN_CONTENT_ID = 'main-content';

/**
 * On every route change: scroll to the top and move focus to the page heading
 * so keyboard and screen-reader users land on the new content. The first
 * render is skipped: the browser already starts at the top, and programmatic
 * focus there would draw a focus ring on page load.
 */
export function useRouteEffects(): void {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return;
    }
    previousPathname.current = pathname;

    window.scrollTo(0, 0);

    const main = document.getElementById(MAIN_CONTENT_ID);
    const heading = main?.querySelector<HTMLElement>('h1');
    const target = heading ?? main;
    target?.focus({ preventScroll: true });
  }, [pathname]);
}
