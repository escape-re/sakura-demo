import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const MAIN_CONTENT_ID = 'main-content';
const HEADING_SELECTOR = 'h1, h2, h3, h4, h5, h6';

/**
 * Scrolls to the element behind a hash and focuses it (or its first heading).
 * Returns false when the hash is empty or points at nothing on this page, so
 * the caller can fall back to the normal route-change behavior.
 *
 * Focusing a plain `<section>` needs a programmatic tab stop, so one is added
 * when the target is not a focusable element itself. That is the same pattern
 * the skip link uses for `<main>`.
 */
function focusHashTarget(hash: string): boolean {
  if (hash === '') {
    return false;
  }

  const id = decodeURIComponent(hash.slice(1));

  if (id === '') {
    return false;
  }

  const target = document.getElementById(id);

  if (target === null) {
    return false;
  }

  const heading = target.querySelector<HTMLElement>(HEADING_SELECTOR);
  const focusTarget = heading ?? target;

  // Headings and sections are not focusable by default; a tabindex of -1 makes
  // them programmatic focus targets without adding them to the Tab order.
  if (!focusTarget.hasAttribute('tabindex')) {
    focusTarget.setAttribute('tabindex', '-1');
  }

  const scrollToTarget = (): void => {
    if (document.contains(target)) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };

  scrollToTarget();
  focusTarget.focus({ preventScroll: true });

  // Web fonts can still change the layout above the section after the first
  // scroll, which would leave the fragment slightly off-screen. Re-scroll on
  // the next frame and once the fonts are ready.
  requestAnimationFrame(scrollToTarget);

  if (typeof document.fonts?.ready.then === 'function') {
    void document.fonts.ready.then(scrollToTarget);
  }

  return true;
}

function focusPageHeading(): void {
  const main = document.getElementById(MAIN_CONTENT_ID);
  const heading = main?.querySelector<HTMLElement>('h1');
  const target = heading ?? main;

  target?.focus({ preventScroll: true });
}

/**
 * On every route change: scroll to the top and move focus to the page heading
 * so keyboard and screen-reader users land on the new content.
 *
 * A hash link (`/privacy#photo-credits`) wins over the top of the page: the
 * browser does not scroll to a fragment that did not exist when the HTML was
 * parsed, so the app scrolls to the section and focuses its heading. This also
 * covers direct deep links and hash-only changes on the current page.
 *
 * The first render without a hash is skipped: the browser already starts at
 * the top, and programmatic focus there would draw a focus ring on page load.
 */
export function useRouteEffects(): void {
  const { pathname, hash } = useLocation();
  const previousPathname = useRef(pathname);
  const previousHash = useRef(hash);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;

      if (hash !== '') {
        focusHashTarget(hash);
      }

      return;
    }

    const pathnameChanged = previousPathname.current !== pathname;
    const hashChanged = previousHash.current !== hash;
    previousPathname.current = pathname;
    previousHash.current = hash;

    if (!pathnameChanged && !hashChanged) {
      return;
    }

    if (focusHashTarget(hash)) {
      return;
    }

    // A hash-only change to a missing anchor must not yank the page to the top.
    if (!pathnameChanged) {
      return;
    }

    window.scrollTo(0, 0);
    focusPageHeading();
  }, [pathname, hash]);
}

/**
 * A repeated click on the anchor that is already in the address bar does not
 * change the location, so the router effect above never runs. Scroll to the
 * same-page target ourselves, without touching the history.
 */
export function useRepeatedHashScroll(): void {
  useEffect(() => {
    function handleClick(event: MouseEvent): void {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const clicked = event.target;

      if (!(clicked instanceof Element)) {
        return;
      }

      const anchor = clicked.closest('a[href]');

      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      const url = new URL(anchor.href, window.location.href);

      if (
        url.origin !== window.location.origin ||
        url.pathname !== window.location.pathname ||
        url.search !== window.location.search ||
        url.hash === '' ||
        url.hash !== window.location.hash
      ) {
        return;
      }

      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));

      if (target === null) {
        return;
      }

      event.preventDefault();
      target.scrollIntoView({ block: 'start' });
    }

    document.addEventListener('click', handleClick, true);

    return () => document.removeEventListener('click', handleClick, true);
  }, []);
}
