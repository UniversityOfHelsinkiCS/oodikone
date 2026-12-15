import { test, expect } from '@playwright/experimental-ct-react'

import { ProviderOrganizationSelectWrapper } from './Wrappers'

const select = '[data-cy="ProviderOrganizationSelect"]'
const both = '[data-cy="ProviderOrganizationSelectOptionBoth"]'
const regular = '[data-cy="ProviderOrganizationSelectOptionRegular"]'
const open = '[data-cy="ProviderOrganizationSelectOptionOpen"]'

test.describe('ProviderOrganizationSelect', () => {
  test('offers every provider when all statistics are available', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: true, open: true }}
        initialState="unifyStats"
      />
    )

    await page.locator(select).click()
    await expect(page.locator(both)).toHaveText('University + Open university')
    await expect(page.locator(both)).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator(regular)).toHaveText('University')
    await expect(page.locator(open)).toHaveText('Open university')
    for (const option of [both, regular, open]) {
      await expect(page.locator(option)).not.toHaveAttribute('aria-disabled', 'true')
    }
  })

  test('disables open university when it has no statistics', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: true, open: false }}
        initialState="unifyStats"
      />
    )

    await page.locator(select).click()
    await expect(page.locator(open)).toHaveText('Open university (not available)')
    await expect(page.locator(open)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.locator(regular)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('disables university when it has no statistics', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: false, open: true }}
        initialState="unifyStats"
      />
    )

    await page.locator(select).click()
    await expect(page.locator(regular)).toHaveText('University (not available)')
    await expect(page.locator(regular)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.locator(open)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('changes the selected provider', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: true, open: true }}
        initialState="unifyStats"
      />
    )

    await page.locator(select).click()
    await page.locator(open).click()
    await expect(page.locator(select).getByRole('combobox')).toHaveText('Open university')
  })
})
