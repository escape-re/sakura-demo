import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/sakura-demo/',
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
