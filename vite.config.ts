import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + hash routes (/#/...) => the same build works under a sub-path or on a custom domain.
// Production builds ship no source maps.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200, sourcemap: false },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
} as any);
