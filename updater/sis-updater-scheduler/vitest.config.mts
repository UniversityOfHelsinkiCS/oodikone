import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    exclude: ['node_modules', 'dist'],
    testTimeout: 10_000,
    projects: [
      {
        extends: true,
        test: {
          name: 'services',
          include: ['tests/services/**/*.test.ts'],
          hookTimeout: 60_000,
          env: {
            CI: 'true',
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
