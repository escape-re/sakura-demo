import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

import { BASE_PATH } from './scripts/base.mjs';

export default defineConfig({
  base: BASE_PATH,
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    clearMocks: true,
    // Nested agent worktrees carry their own node_modules and React copy, so
    // discovering their tests makes cleanup and DOM queries ambiguous.
    exclude: [...configDefaults.exclude, '**/.worktrees/**'],
  },
});
