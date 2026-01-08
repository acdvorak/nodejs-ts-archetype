import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true, // ✅ important
    include: ['eslint-rules/**/*.test.ts'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/out/**',
      '**/.next/**',
      '**/release/**',
    ],
    reporters: ['default'],
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
  esbuild: {
    target: 'es2022',
    sourcemap: true,
  },
});
