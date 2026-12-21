import { test as base, expect } from '@playwright/test'
import { isMissingCI } from './commands'

type TestFixtures = {
  requiresCI: void
}

export const test = base.extend<TestFixtures>({
  requiresCI: [
    async ({}, use, testInfo) => {
      if (testInfo.tags.includes('@requires-ci')) {
        const missingCI = await isMissingCI()
        testInfo.fail(missingCI, 'Test fails without CI environment')
      }

      await use()
    },
    { auto: true },
  ],
})

export { expect }
