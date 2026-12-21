import { test as base, expect } from '@playwright/experimental-ct-react'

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
    async ({ router, user }, use) => {
      await router.route('**/api/login', route => route.fulfill({ json: { user } }))
      await use()
    },
    { auto: true },
  ],
  mockBanners: [
    async ({ router }, use) => {
      await router.route('**/api/banners', route => route.fulfill({ json: [] }))
      await use()
    },
    { auto: true },
  ],
  mockStudyProgrammePins: [
    async ({ router }, use) => {
      await router.route('**/api/study-programme-pins', route => route.fulfill({ json: { studyProgrammes: [] } }))
      await use()
    },
    { auto: true },
  ],
})

export { expect }
