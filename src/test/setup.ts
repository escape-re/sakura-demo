import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// Pure-seam tests run in the Node environment and must not touch the DOM.
const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';

if (hasDom) {
  Object.defineProperty(window, 'scrollTo', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });

  // jsdom has no layout, so fragment scrolling is a no-op stub the tests can watch.
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
}

beforeEach(() => {
  if (!hasDom) {
    return;
  }

  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.mocked(window.scrollTo).mockClear();
  vi.mocked(Element.prototype.scrollIntoView).mockClear();
});

afterEach(() => {
  if (!hasDom) {
    return;
  }

  cleanup();
  document.title = '';
  // The Metrika tag guard lives in the DOM, so tests that set an id must clear
  // the injected tag and the counter stub to start the next test from zero.
  for (const script of document.querySelectorAll('script[data-sakura-metrika-id]')) {
    script.remove();
  }
  delete window.ym;
});
