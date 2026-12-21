import { test, expect } from '../../fixtures'

import { ProviderOrganizationSelectWrapper } from './Wrappers'

const select = 'ProviderOrganizationSelect'
const both = 'ProviderOrganizationSelectOptionBoth'
const regular = 'ProviderOrganizationSelectOptionRegular'
const open = 'ProviderOrganizationSelectOptionOpen'

test.describe('ProviderOrganizationSelect', () => {
  test('offers every provider when all statistics are available', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: true, open: true }}
        initialState="unifyStats"
      />
    )

    await page.getByTestId(select).click()
    await expect(page.getByTestId(both)).toHaveText('University + Open university')
    await expect(page.getByTestId(both)).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByTestId(regular)).toHaveText('University')
    await expect(page.getByTestId(open)).toHaveText('Open university')
    for (const option of [both, regular, open]) {
      await expect(page.getByTestId(option)).not.toHaveAttribute('aria-disabled', 'true')
    }
  })

  test('disables open university when it has no statistics', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: true, open: false }}
        initialState="unifyStats"
      />
    )

    await page.getByTestId(select).click()
    await expect(page.getByTestId(open)).toHaveText('Open university (not available)')
    await expect(page.getByTestId(open)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByTestId(regular)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('disables university when it has no statistics', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: false, open: true }}
        initialState="unifyStats"
      />
    )

    await page.getByTestId(select).click()
    await expect(page.getByTestId(regular)).toHaveText('University (not available)')
    await expect(page.getByTestId(regular)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByTestId(open)).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('changes the selected provider', async ({ mount, page }) => {
    await mount(
      <ProviderOrganizationSelectWrapper
        availableStats={{ unify: true, university: true, open: true }}
        initialState="unifyStats"
      />
    )

    await page.getByTestId(select).click()
    await page.getByTestId(open).click()
    await expect(page.getByTestId(select).getByRole('combobox')).toHaveText('Open university')
  })
})
