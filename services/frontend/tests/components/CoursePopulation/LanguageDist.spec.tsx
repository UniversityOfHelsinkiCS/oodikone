import { test, expect } from '@playwright/experimental-ct-react'

import { LanguageDistWrapper } from './LanguageDistWrapper'

test.describe('CoursePopulationLanguageDist', () => {
  test('counts each student by the language of their first attainment with a language', async ({ mount, page }) => {
    await mount(
      <LanguageDistWrapper
        attainments={{
          '001': [{ date: '2022-01-01', language: 'fi' }],
          '002': [
            { date: '2022-05-01', language: 'sv' },
            { date: '2021-05-01', language: 'fi' },
          ],
          '003': [
            { date: '2021-01-01', language: null },
            { date: '2022-01-01', language: 'en' },
          ],
          '004': [],
        }}
      />
    )

    await expect(page.getByText('(n = 3)')).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveText(['finnish266.7%', 'english133.3%'])
  })

  test('shows an unknown language code as it is', async ({ mount, page }) => {
    await mount(<LanguageDistWrapper attainments={{ '001': [{ date: '2022-01-01', language: 'de' }] }} />)

    await expect(page.locator('tbody tr')).toHaveText(['de1100.0%'])
  })

  test('says when no attainment has a language', async ({ mount, page }) => {
    await mount(<LanguageDistWrapper attainments={{ '001': [{ date: '2022-01-01', language: null }], '002': [] }} />)

    await expect(page.getByText('No data available')).toBeVisible()
  })
})
