import { defineConfig } from 'vitest/config';

export default defineConfig({ test: {
  include: ['src/**/*.test.{ts,tsx}'], environment: 'jsdom',
  coverage: { provider: 'v8', include: ['src/**/*.{ts,tsx}'], exclude: ['src/**/*.test.*', 'src/**/mock*.ts', 'src/vite-env.d.ts'],
    reporter: ['text', 'html', 'json-summary'] },
} });
