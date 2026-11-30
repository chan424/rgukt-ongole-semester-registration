import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + hash routes (/#/...) => the same build works on
// https://chan424.github.io/rgukt-ongole-semester-registration/ and on a custom domain.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200, sourcemap: false },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
