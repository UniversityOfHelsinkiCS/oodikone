import type { Page } from '@playwright/test'
import { test, expect } from '../../fixtures'

const degreeProgrammes = {
  KH50_005: {
    code: 'KH50_005',
    curriculumPeriodIds: ['hy-lv-76'],
    degreeProgrammeType: 'urn:code:degree-program-type:bachelors-degree',
    name: { fi: 'Tietojenkäsittelytieteen kandiohjelma' },
    progId: 'TKT',
  },
  '820050-ma': {
    code: '820050-ma',
    curriculumPeriodIds: ['hy-lv-76'],
    degreeProgrammeType: 'urn:code:degree-program-type:masters-degree',
    name: { fi: 'Biotekniikka (ylempi)' },
    progId: '820050-ma',
  },
  '320001': {
    code: '320001',
    curriculumPeriodIds: ['hy-lv-76'],
    degreeProgrammeType: 'urn:code:degree-program-type:postgraduate-professional',
    name: { fi: 'Erikoislääkärikoulutus' },
    progId: '320001',
  },
}

const nonDegreeEducations = {
  '447000': {
    code: '447000',
    curriculumPeriodIds: ['hy-lv-76'],
    degreeProgrammeType: null,
    name: { fi: 'Erikoistumiskoulutus' },
    progId: '447000',
  },
}

const programmeSelector = (page: Page) => page.getByTestId('population-programme-selector').locator('input')

test.describe('PopulationSearchForm programme tabs', () => {
  test.use({ user: { roles: ['admin'] } })

  test.beforeEach(async ({ page }) => {
    await page.route('**/api/populationstatistics/studyprogrammes', route =>
      route.fulfill({ json: { allProgrammes: degreeProgrammes, filteredProgrammes: degreeProgrammes } })
    )
    await page.route('**/api/populationstatistics/nondegreeeducations', route =>
      route.fulfill({ json: nonDegreeEducations })
    )
  })

  test('lists degree programmes without non-degree educations on the first tab', async ({ mount, page }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await page.getByLabel('Hide pre-2017 programmes').uncheck()
    await programmeSelector(page).click()

    const options = page.getByRole('option')
    await expect(options.filter({ hasText: 'Tietojenkäsittelytieteen kandiohjelma' })).toBeVisible()
    await expect(options.filter({ hasText: 'Biotekniikka (ylempi)' })).toBeVisible()
    await expect(options.filter({ hasText: 'Erikoislääkärikoulutus' })).toHaveCount(0)
    await expect(options.filter({ hasText: 'Erikoistumiskoulutus' })).toHaveCount(0)
  })

  test('filters out pre-2017 programmes with the toggle', async ({ mount, page }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await page.getByLabel('Hide pre-2017 programmes').check()
    await programmeSelector(page).click()

    const options = page.getByRole('option')
    await expect(options.filter({ hasText: 'Tietojenkäsittelytieteen kandiohjelma' })).toBeVisible()
    await expect(options.filter({ hasText: 'Biotekniikka (ylempi)' })).toHaveCount(0)
  })

  test('lists postgraduate professional programmes and non-degree educations on the second tab', async ({
    mount,
    page,
  }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await page.getByLabel('Hide pre-2017 programmes').check()
    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await expect(page.getByLabel('Hide pre-2017 programmes')).toHaveCount(0)

    await programmeSelector(page).click()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(2)
    await expect(options.filter({ hasText: 'Erikoislääkärikoulutus' })).toBeVisible()
    await expect(options.filter({ hasText: 'Erikoistumiskoulutus' })).toBeVisible()
  })

  test('clears the selected programme when switching tabs', async ({ mount, page }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await programmeSelector(page).click()
    await page.getByRole('option', { name: /Erikoistumiskoulutus/ }).click()
    await expect(programmeSelector(page)).toHaveValue('Erikoistumiskoulutus - 447000')
    await expect(page.getByRole('button', { name: 'See class' })).toBeEnabled()

    await page.getByRole('tab', { name: 'Degree programmes' }).click()
    await expect(programmeSelector(page)).toHaveValue('')
    await expect(page.getByRole('button', { name: 'See class' })).toBeDisabled()
  })

  test('shows the study track selector only on the degree programmes tab', async ({ mount, page }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await expect(page.getByText('Study track (optional)')).toBeVisible()
    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await expect(page.getByText('Study track (optional)')).toHaveCount(0)
  })

  test('includes exchange and non-degree students for non-degree educations', async ({ mount, page }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await programmeSelector(page).click()
    await page.getByRole('option', { name: /Erikoistumiskoulutus/ }).click()
    await page.getByRole('button', { name: 'See class' }).click()

    await expect
      .poll(() => new URL(page.url()).searchParams.getAll('studentStatuses'))
      .toEqual(['EXCHANGE', 'NONDEGREE'])
  })

  test('includes no extra student groups for degree programmes', async ({ mount, page }) => {
    await mount('components/PopulationSearch/PopulationSearchForm/Default')

    await programmeSelector(page).click()
    await page.getByRole('option', { name: /Tietojenkäsittelytieteen kandiohjelma/ }).click()
    await page.getByRole('button', { name: 'See class' }).click()

    await expect.poll(() => new URL(page.url()).searchParams.get('programme')).toBe('KH50_005')
    expect(new URL(page.url()).searchParams.getAll('studentStatuses')).toEqual([])
  })
})

test.describe('PopulationSearchForm without full access', () => {
  test.use({ user: { roles: [], programmeRights: [] } })

  const mountWithRights = async ({ page, mount }, filteredProgrammes: Record<string, unknown>) => {
    await page.route('**/api/populationstatistics/studyprogrammes', route =>
      route.fulfill({ json: { allProgrammes: degreeProgrammes, filteredProgrammes } })
    )
    await page.route('**/api/populationstatistics/nondegreeeducations', route => route.fulfill({ json: {} }))
    await mount('components/PopulationSearch/PopulationSearchForm/Default')
  }

  test('hides the tabs when the user has no non-degree educations', async ({ page, mount }) => {
    await mountWithRights({ page, mount }, { KH50_005: degreeProgrammes.KH50_005 })

    await programmeSelector(page).click()
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('tab')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Degree programme' })).toBeVisible()
  })

  test('shows the tabs when the user has rights to a postgraduate professional programme', async ({ page, mount }) => {
    await mountWithRights({ page, mount }, { KH50_005: degreeProgrammes.KH50_005, 320001: degreeProgrammes['320001'] })

    await programmeSelector(page).click()
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: /Erikoislääkärikoulutus/ })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Degree programme' })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await programmeSelector(page).click()
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: /Erikoislääkärikoulutus/ })).toBeVisible()
  })
})
