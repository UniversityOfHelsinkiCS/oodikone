import { test, expect } from '@playwright/experimental-ct-react'
import type { Page } from '@playwright/test'

import { StudentSearchWrapper } from './Wrappers'

const programme = (name: string) => ({ name: { fi: name, en: name } })

const foundStudents = [
  {
    studentNumber: '010000001',
    firstNames: 'Teppo',
    lastName: 'Testinen',
    started: '2020-08-01',
    credits: 120,
    activeStudyRights: [
      { id: 'sr-1', studyRightElements: [programme('Matematiikka'), programme('Fysiikka')] },
      { id: 'sr-2', studyRightElements: [programme('Fysiikka')] },
    ],
  },
  {
    studentNumber: '010000002',
    firstNames: 'Maija',
    lastName: 'Testinen',
    started: null,
    credits: 0,
    activeStudyRights: [],
  },
]

test.describe('StudentSearch', () => {
  let searchTerms: string[]

  test.beforeEach(async ({ router }) => {
    searchTerms = []
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: [] } } }))
    await router.route('**/api/students/?searchTerm=*', route => {
      const searchTerm = new URL(route.request().url()).searchParams.get('searchTerm') ?? ''
      searchTerms.push(searchTerm)
      return route.fulfill({ json: searchTerm === 'Testinen' || searchTerm === '010000001' ? foundStudents : [] })
    })
  })

  const search = (page: Page, value: string) => page.locator('[data-cy="student-search"] input').fill(value)

  test('asks for a more accurate name under four characters', async ({ mount, page }) => {
    await mount(<StudentSearchWrapper />)

    for (const value of ['T', 'Te', 'Tes']) {
      await search(page, value)
      await expect(page.getByText('Search term is not accurate enough')).toBeVisible()
    }
    await search(page, 'Test')
    await expect(page.getByText('Search term is not accurate enough')).toHaveCount(0)
  })

  test('searches by student number only from six digits', async ({ mount, page }) => {
    await mount(<StudentSearchWrapper />)

    await search(page, '01000')
    await page.waitForTimeout(1500)
    expect(searchTerms).toEqual([])

    await search(page, '010000001')
    await expect(page.locator('tbody tr')).toHaveCount(2)
    expect(searchTerms).toEqual(['010000001'])
  })

  test('shows the results without names by default', async ({ mount, page }) => {
    await mount(<StudentSearchWrapper />)

    await search(page, 'Testinen')
    await expect(page.locator('thead th')).toHaveText(['Student number', 'Started', 'Credits', 'Active study rights'])
    await expect(page.locator('tbody tr').first().locator('td')).toHaveText([
      '010000001',
      '01.08.2020',
      '120',
      'FysiikkaMatematiikka',
    ])
    await expect(page.locator('tbody tr').nth(1).locator('td')).toHaveText(['010000002', 'Unavailable', '0', ''])
  })

  test('shows the names when they are toggled on', async ({ mount, page }) => {
    await mount(<StudentSearchWrapper />)

    await search(page, 'Testinen')
    await page.locator('[data-cy="toggleStudentNames"]').click()
    await expect(page.locator('thead th')).toHaveText([
      'Last name',
      'First names',
      'Student number',
      'Started',
      'Credits',
      'Active study rights',
    ])
    await expect(page.locator('tbody tr').first()).toContainText('TestinenTeppo010000001')
  })

  test('says when no students are found', async ({ mount, page }) => {
    await mount(<StudentSearchWrapper />)

    await search(page, 'Nobody')
    await expect(page.getByText('No students found')).toBeVisible()
    await expect(page.locator('table')).toHaveCount(0)
  })

  test('opens the student page when a result is clicked', async ({ mount, page }) => {
    await mount(<StudentSearchWrapper />)

    await search(page, 'Testinen')
    await page.getByRole('cell', { name: '010000001' }).click()
    await expect(page).toHaveURL(/\/students\/010000001$/)
  })
})
