import { test as base, expect } from '@playwright/test'

type MockUser = {
  roles: string[]
  isAdmin?: boolean
  programmeRights?: { code: string; limited: boolean }[]
}

type Fixtures = {
  user: MockUser
  mockLogin: void
  mockBanners: void
  mockStudyProgrammePins: void
}

export const test = base.extend<Fixtures>({
  user: [{ roles: [] }, { option: true }],
  mockLogin: [
    async ({ page, user }, use) => {
      await page.route('**/api/login', route => route.fulfill({ json: { user } }))
      await use()
    },
    { auto: true },
  ],
  mockBanners: [
    async ({ page }, use) => {
      await page.route('**/api/banners', route => route.fulfill({ json: [] }))
      await use()
    },
    { auto: true },
  ],
  mockStudyProgrammePins: [
    async ({ page }, use) => {
      await page.route('**/api/study-programme-pins', route => route.fulfill({ json: { studyProgrammes: [] } }))
      await use()
    },
    { auto: true },
  ],
})

export { expect }
