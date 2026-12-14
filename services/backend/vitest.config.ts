import path from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    reporters: ['tree'],
    exclude: ['./dist', 'node_modules'],
    setupFiles: ['./tests/setup.ts'],
    pool: 'threads',
    testTimeout: 10_000, // 10s timeout
    sequence: {
      concurrent: true, // Enable parallel tests by default
    },
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] },
      },
      {
        extends: true,
        test: {
          name: 'database',
          include: ['tests/access/**/*.test.ts', 'tests/api/**/*.test.ts', 'tests/services/**/*.test.ts'],
          globalSetup: ['./tests/migrateDatabases.ts'],
          // Every test file opens its own pools in parallel, so the default size exhausts Postgres connections
          env: { DB_MAX_CONNECTIONS: '5' },
        },
      },
    ],
  },
})
