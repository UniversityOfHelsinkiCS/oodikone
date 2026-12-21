import { test, expect } from '../../fixtures'

import { faculty } from './fixtures'
import { GraduationTimesTabWrapper } from './Wrappers'

test.describe('Faculty graduation times tab', () => {
  test.beforeEach(async ({ router }) => {
    await router.route('**/api/faculties/*/graduationtimes*', route => route.fulfill({ status: 404 }))
  })

  test('info box contains the correct information', async ({ mount, page }) => {
    await mount(<GraduationTimesTabWrapper faculty={faculty} />)

    const content = page.getByTestId('average-graduation-times-info-box-content')
    await page.getByTestId('average-graduation-times-info-box-button').click()
    await expect(content).toContainText('Opiskelijoiden keskimääräiset')
    await page.getByLabel('close-infobox').click()
    await expect(content).toBeHidden()
  })
})
