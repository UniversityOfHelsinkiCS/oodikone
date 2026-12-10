import path from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    exclude: ['node_modules', 'dist'],
    testTimeout: 10_000,
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] },
      },
      {
        extends: true,
        test: {
          name: 'services',
          include: ['tests/services/**/*.test.ts'],
          hookTimeout: 60_000,
          env: {
            CI: 'true',
            DB_URL: 'postgres://postgres@localhost:12345/sis-db',
            SIS_PASSWORD: 'postgres',
            SIS_IMPORTER_HOST: 'localhost',
            SIS_IMPORTER_PORT: '12346',
            SIS_IMPORTER_USER: 'postgres',
            SIS_IMPORTER_PASSWORD: 'postgres',
            SIS_IMPORTER_DATABASE: 'sis-importer-db',
            REDIS_HOST: 'localhost',
          },
        },
      },
    ],
  },
})
