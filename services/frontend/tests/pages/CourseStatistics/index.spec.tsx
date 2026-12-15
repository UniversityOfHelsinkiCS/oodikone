import { test, expect } from '@playwright/experimental-ct-react'

import { CourseStatistics } from '@/pages/CourseStatistics'
import { SearchForm } from '@/pages/CourseStatistics/SearchForm'
import { ReduxWrapper } from '../../ReduxWrapper'

test.describe('Course statistics search', () => {
  test.beforeEach(async ({ page, router }) => {
    // Set time to spring 2026 so that curriculums work
    await page.clock.setSystemTime('2026-03-06')

    void (await router.route('**/api/login', async route => {
      const json = { user: { roles: ['admin'] } }
      await route.fulfill({ json })
    }))

    void (await router.route('**/api/courseyearlystats*', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/codes', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/maxYearsToCreatePopulationFrom*', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/courseyearlystats*', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/coursesmulti*', async route => {
      const json = {
        courses: [
          {
            id: 'tkt10002-id',
            groupId: 'hy-CU-tkt10002',
            code: 'TKT10002',
            name: { fi: 'Ohjelmoinnin perusteet' },
            substitutionGroups: [],
            minAttainmentDate: new Date('2021-08-01').toISOString(),
            maxAttainmentDate: new Date('2022-08-01').toISOString(),
          },
          {
            id: 'tkt10003-id',
            groupId: 'hy-CU-tkt10003',
            code: 'TKT10003',
            name: { fi: 'Ohjelmoinnin jatkokurssi' },
            substitutionGroups: [],
            minAttainmentDate: new Date('2021-08-01').toISOString(),
            maxAttainmentDate: new Date('2022-08-01').toISOString(),
          },
        ],
      }
      void (await route.fulfill({ json }))
    }))
  })

  test('should mount correctly', async ({ mount }) => {
    const component = await mount(<ReduxWrapper component={<CourseStatistics />} />)
    await expect(component).toContainText('Course statistics')
  })

  test('should return courses with matching name', async ({ mount }) => {
    const component = await mount(<ReduxWrapper component={<CourseStatistics />} />)
    await expect(component).toContainText('Search for courses')
    await component.getByLabel('Name').fill('Ohjelmoinnin')
    await expect(component).toContainText('Ohjelmoinnin perusteet')
    await expect(component).toContainText('Ohjelmoinnin jatkokurssi')
  })

  test('should return courses with matching code', async ({ mount }) => {
    const component = await mount(<ReduxWrapper component={<CourseStatistics />} />)
    await expect(component).toContainText('Search for courses')
    await component.getByLabel('Code').fill('TKT')
    await expect(component).toContainText('Ohjelmoinnin perusteet')
    await expect(component).toContainText('Ohjelmoinnin jatkokurssi')
  })

  test('offers selecting all search results only when multiple courses can be selected', async ({ mount }) => {
    const component = await mount(<ReduxWrapper component={<SearchForm />} />)
    await component.getByLabel('Code').fill('TKT')
    await expect(component).toContainText('Ohjelmoinnin jatkokurssi')

    const toggle = component.locator('[data-cy="select-multiple-courses-toggle"]')
    await expect(toggle).not.toBeChecked()
    await expect(component.getByRole('button', { name: 'Select all search results' })).toHaveCount(0)

    await toggle.click()
    await expect(toggle).toBeChecked()
    await expect(component.getByRole('button', { name: 'Select all search results' })).toBeVisible()
  })

  test('should exclude custom courses unless the switch is on', async ({ mount, router }) => {
    const includeCustomParams: (string | null)[] = []
    void (await router.route('**/api/coursesmulti*', async route => {
      includeCustomParams.push(new URL(route.request().url()).searchParams.get('includeCustom'))
      void (await route.fulfill({ json: { courses: [] } }))
    }))

    const component = await mount(<ReduxWrapper component={<CourseStatistics />} />)
    const includeCustomToggle = component.getByLabel('Include custom courses')
    await expect(includeCustomToggle).not.toBeChecked()

    await component.getByLabel('Code').fill('TKT')
    await expect.poll(() => includeCustomParams.at(-1)).toBe('false')

    await includeCustomToggle.check()
    await expect.poll(() => includeCustomParams.at(-1)).toBe('true')
  })
})

test.describe('Course statistics', () => {
  test.beforeEach(async ({ router }) => {
    void (await router.route('**/api/login', async route => {
      const json = { user: { roles: ['admin'] } }
      await route.fulfill({ json })
    }))

    void (await router.route('**/api/courseyearlystats*', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/codes', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/maxYearsToCreatePopulationFrom*', async route => {
      const json = {}
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/courseyearlystats*', async route => {
      const json = [
        {
          unifyStats: {
            courseCode: 'TKT10002',
            name: { fi: 'Ohjelmoinnin perusteet' },
            statistics: [],
          },
          regularStats: {},
          openStats: {},
        },
      ]
      void (await route.fulfill({ json }))
    }))

    void (await router.route('**/api/coursesmulti*', async route => {
      const json = {
        courses: [
          {
            id: 'tkt10002-id',
            groupId: 'hy-CU-tkt10002',
            code: 'TKT10002',
            name: { fi: 'Ohjelmoinnin perusteet' },
            substitutionGroups: [],
            minAttainmentDate: new Date('2021-08-01').toISOString(),
            maxAttainmentDate: new Date('2022-08-01').toISOString(),
          },
          {
            id: 'tkt10003-id',
            groupId: 'hy-CU-tkt10003',
            code: 'TKT10003',
            name: { fi: 'Ohjelmoinnin jatkokurssi' },
            substitutionGroups: [],
            minAttainmentDate: new Date('2021-08-01').toISOString(),
            maxAttainmentDate: new Date('2022-08-01').toISOString(),
          },
        ],
      }
      void (await route.fulfill({ json }))
    }))
  })

  // TODO: Finish this
  test.skip('should open a course when clicked', async ({ mount }) => {
    const component = await mount(<ReduxWrapper component={<CourseStatistics />} />)
    await expect(component).toContainText('Search for courses')

    await component.getByLabel('Combine substitutions').click()
    await component.getByLabel('Code').fill('TKT')

    await expect(component).toContainText('Ohjelmoinnin perusteet')
    await component.getByRole('cell', { name: 'Ohjelmoinnin perusteet' }).click()

    await expect(component).toContainText('Selected course')
  })
})
