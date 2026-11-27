import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

Object.defineProperty(window, 'scrollTo', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  document.title = '';
  // The Metrika tag guard lives in the DOM, so tests that set an id must clear
  // the injected tag and the counter stub to start the next test from zero.
  for (const script of document.querySelectorAll('script[data-sakura-metrika-id]')) {
    script.remove();
  }
  delete window.ym;
});
