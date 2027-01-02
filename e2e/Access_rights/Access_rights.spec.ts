import { expect, test } from '@playwright/test'
import { testMockTime, userHeaders } from '../support/commands'
import { baseRoutes, type UserInfo } from './helper'

test.describe.configure({ mode: 'parallel' })

for (const user of userHeaders) {
  if (user.uid === 'admin') continue
  test.describe(`${user.displayname}`, () => {
    let userInfo: UserInfo | undefined

    test.beforeAll(async ({ request }) => {
      const response = await request.get('/api/login', { headers: user })
      userInfo = (await response.json())?.user
    })

    test.beforeEach(async ({ page }) => {
      expect(userInfo).toBeDefined()

      // Inject user headers into all API calls and fail if any of them results in a server error
      await page.route('**/api/**', async route => {
        const response = await route.fetch({
          headers: {
            ...route.request().headers(),
            ...user,
            'x-test-now': testMockTime,
          },
        })
        expect(response.status(), `${route.request().method()} ${route.request().url()}`).toBeLessThan(500)
        await route.fulfill({ response })
      })
    })

    test.afterEach(async ({ page }) => {
      await page.unrouteAll({ behavior: 'ignoreErrors' })
    })

    for (const [route, requirements] of baseRoutes) {
      test(`access to ${route} matches rights`, async ({ page }) => {
        // TODO: JAMI mock needed to make this test deterministic
        test.skip(user.uid === 'onlyiamrights' && route === '/coursestatistics')

        await page.goto(route)

        const { userId, roles = [], programmeRights = [], iamGroups = [] } = userInfo ?? {}
        const hasProgrammeRights = programmeRights.length > 0

        const requiredUserId = !requirements.userId || requirements.userId === userId
        const requiredRoles = !requirements.roles || requirements.roles.some(role => roles.includes(role))
        const requiredIamGroups =
          !requirements.iamGroups || requirements.iamGroups.some(group => iamGroups.includes(group))
        let requiredRights = !requirements.requireProgrammeRights || hasProgrammeRights

        if (requirements.programmeRights) {
          const programmeCodes = programmeRights.map(prog => prog.code)
          requiredRights =
            requirements.programmeRights.length === 0
              ? hasProgrammeRights
              : roles.includes('fullSisuAccess') ||
                requirements.programmeRights.every(right => programmeCodes.includes(right))
        }

        // This is defined in frontend ProtectedRoute component.
        const specialNeedsRoutes = [
          'populations',
          'study-programme',
          'coursepopulation',
          'coursestatistics',
          'students',
          'custompopulation',
        ]

        const mankeli = specialNeedsRoutes.some(path => route.includes(path))
          ? requiredRoles || requiredRights
          : requiredRoles && requiredRights

        const shouldHaveAccess = route.includes('/close-to-graduation')
          ? (requiredRoles || programmeRights.filter(prog => !prog.limited).length > 0) && requiredUserId
          : mankeli && requiredUserId && requiredIamGroups

        if (shouldHaveAccess) {
          await expect(page.getByRole('heading', { name: 'Something broke' })).not.toBeVisible()
          await expect(page.getByRole('heading', { name: 'Access denied' })).not.toBeVisible()
        } else {
          await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
        }
      })
    }
  })
}
