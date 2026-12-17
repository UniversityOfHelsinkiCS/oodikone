import { test, expect } from '@playwright/experimental-ct-react'

import { PopulationSearchForm } from '@/components/PopulationSearch/PopulationSearchForm'
import { ReduxWrapper } from '../../ReduxWrapper'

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

const programmeSelector = '[data-cy="population-programme-selector"] input'

test.describe('PopulationSearchForm programme tabs', () => {
  test.beforeEach(async ({ router }) => {
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: ['admin'] } } }))
    await router.route('**/api/banners', route => route.fulfill({ json: {} }))
    await router.route('**/api/study-programme-pins', route => route.fulfill({ json: {} }))
    await router.route('**/api/populationstatistics/studyprogrammes', route =>
      route.fulfill({ json: { allProgrammes: degreeProgrammes, filteredProgrammes: degreeProgrammes } })
    )
    await router.route('**/api/populationstatistics/nondegreeeducations', route =>
      route.fulfill({ json: nonDegreeEducations })
    )
  })

  test('lists degree programmes without non-degree educations on the first tab', async ({ mount, page }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await page.getByLabel('Hide pre-2017 programmes').uncheck()
    await page.locator(programmeSelector).click()

    const options = page.getByRole('option')
    await expect(options.filter({ hasText: 'Tietojenkäsittelytieteen kandiohjelma' })).toBeVisible()
    await expect(options.filter({ hasText: 'Biotekniikka (ylempi)' })).toBeVisible()
    await expect(options.filter({ hasText: 'Erikoislääkärikoulutus' })).toHaveCount(0)
    await expect(options.filter({ hasText: 'Erikoistumiskoulutus' })).toHaveCount(0)
  })

  test('filters out pre-2017 programmes with the toggle', async ({ mount, page }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await page.getByLabel('Hide pre-2017 programmes').check()
    await page.locator(programmeSelector).click()

    const options = page.getByRole('option')
    await expect(options.filter({ hasText: 'Tietojenkäsittelytieteen kandiohjelma' })).toBeVisible()
    await expect(options.filter({ hasText: 'Biotekniikka (ylempi)' })).toHaveCount(0)
  })

  test('lists postgraduate professional programmes and non-degree educations on the second tab', async ({
    mount,
    page,
  }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await page.getByLabel('Hide pre-2017 programmes').check()
    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await expect(page.getByLabel('Hide pre-2017 programmes')).toHaveCount(0)

    await page.locator(programmeSelector).click()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(2)
    await expect(options.filter({ hasText: 'Erikoislääkärikoulutus' })).toBeVisible()
    await expect(options.filter({ hasText: 'Erikoistumiskoulutus' })).toBeVisible()
  })

  test('clears the selected programme when switching tabs', async ({ mount, page }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await page.locator(programmeSelector).click()
    await page.getByRole('option', { name: /Erikoistumiskoulutus/ }).click()
    await expect(page.locator(programmeSelector)).toHaveValue('Erikoistumiskoulutus - 447000')
    await expect(page.getByRole('button', { name: 'See class' })).toBeEnabled()

    await page.getByRole('tab', { name: 'Degree programmes' }).click()
    await expect(page.locator(programmeSelector)).toHaveValue('')
    await expect(page.getByRole('button', { name: 'See class' })).toBeDisabled()
  })

  test('shows the study track selector only on the degree programmes tab', async ({ mount, page }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await expect(page.getByText('Study track (optional)')).toBeVisible()
    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await expect(page.getByText('Study track (optional)')).toHaveCount(0)
  })

  test('includes exchange and non-degree students for non-degree educations', async ({ mount, page }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await page.locator(programmeSelector).click()
    await page.getByRole('option', { name: /Erikoistumiskoulutus/ }).click()
    await page.getByRole('button', { name: 'See class' }).click()

    await expect
      .poll(() => new URL(page.url()).searchParams.getAll('studentStatuses'))
      .toEqual(['EXCHANGE', 'NONDEGREE'])
  })

  test('includes no extra student groups for degree programmes', async ({ mount, page }) => {
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)

    await page.locator(programmeSelector).click()
    await page.getByRole('option', { name: /Tietojenkäsittelytieteen kandiohjelma/ }).click()
    await page.getByRole('button', { name: 'See class' }).click()

    await expect.poll(() => new URL(page.url()).searchParams.get('programme')).toBe('KH50_005')
    expect(new URL(page.url()).searchParams.getAll('studentStatuses')).toEqual([])
  })
})

test.describe('PopulationSearchForm without full access', () => {
  const mountWithRights = async ({ router, mount }, filteredProgrammes: Record<string, unknown>) => {
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: [], programmeRights: [] } } }))
    await router.route('**/api/banners', route => route.fulfill({ json: {} }))
    await router.route('**/api/study-programme-pins', route => route.fulfill({ json: {} }))
    await router.route('**/api/populationstatistics/studyprogrammes', route =>
      route.fulfill({ json: { allProgrammes: degreeProgrammes, filteredProgrammes } })
    )
    await router.route('**/api/populationstatistics/nondegreeeducations', route => route.fulfill({ json: {} }))
    await mount(<ReduxWrapper component={<PopulationSearchForm />} />)
  }

  test('hides the tabs when the user has no non-degree educations', async ({ router, mount, page }) => {
    await mountWithRights({ router, mount }, { KH50_005: degreeProgrammes.KH50_005 })

    await page.locator(programmeSelector).click()
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('tab')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Degree programme' })).toBeVisible()
  })

  test('shows the tabs when the user has rights to a postgraduate professional programme', async ({
    router,
    mount,
    page,
  }) => {
    await mountWithRights(
      { router, mount },
      { KH50_005: degreeProgrammes.KH50_005, 320001: degreeProgrammes['320001'] }
    )

    await page.locator(programmeSelector).click()
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: /Erikoislääkärikoulutus/ })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Degree programme' })).toHaveCount(0)

    await page.getByRole('tab', { name: 'Non-degree educations' }).click()
    await page.locator(programmeSelector).click()
    await expect(page.getByRole('option')).toHaveCount(1)
    await expect(page.getByRole('option', { name: /Erikoislääkärikoulutus/ })).toBeVisible()
  })
})
