import { expect, Page } from '@playwright/test'
import { init } from '../support/commands'
import { test } from '../support/fixtures'

const tagName = `tag-${new Date().getTime()}`
const selectYear = async (page: Page, year: number) => {
  await page.getByLabel('Associated start year (optional)').fill(year.toString())
}

const deleteTag = async (page: Page, tagName: string) => {
  await page.getByTestId(`delete-tag-${tagName}-button`).click()
  await expect(page.getByText('Delete tag', { exact: true })).toBeVisible()
  await expect(page.getByText('Are you sure you want to delete tag')).toBeVisible()
  await page.getByTestId('confirm-delete-tag-button').click()
}

test.describe('Tags tab', () => {
  test.beforeEach(async ({ page }) => {
    await init(page, '/study-programme')
    await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
    await page.getByTestId('TagsTab').click()

    // We need to wait for tag page to load or there is no delete buttons
    await expect(page.getByText('Create new tag')).toBeVisible()

    // Delete tags until none remain
    const deleteButtons = page.locator('[data-cy^=delete-tag-]')
    while ((await deleteButtons.count()) > 0) {
      const count = await deleteButtons.count()

      await deleteButtons.first().click()
      await page.getByTestId('confirm-delete-tag-button').click()

      // Helps playwright to wait for the deleted tag acually being removed from DOM
      await expect(deleteButtons).toHaveCount(count - 1)
    }
  })

  test('info box', async ({ page }) => {
    await page.getByTestId('create-new-tag-info-box-button').click()
    await expect(page.getByTestId('create-new-tag-info-box-content').getByText('Create')).toBeVisible()
  })

  test.describe('Adding tags to populations and removing them works', () => {
    test.beforeEach(async ({ page }) => {
      await expect(page.getByText('This degree programme does not have any tags yet')).toBeVisible()
      await page.getByTestId('tag-name-text-field').getByRole('textbox').fill(tagName)
    })

    test.afterEach(async ({ page }) => {
      await deleteTag(page, tagName)
      await expect(page.getByText('This degree programme does not have any tags yet')).toBeVisible()
    })

    test('can create and delete tags without start year', async ({ page }) => {
      await page.getByTestId('create-button').click()
      await expect(page.getByText(tagName)).toBeVisible()
      await expect(page.getByText('No associated start year')).toBeVisible()
    })

    test('can create and delete tags with start year', async ({ page }) => {
      await selectYear(page, 2022)
      await page.getByTestId('create-button').click()
      await expect(page.getByText(tagName)).toBeVisible()
      await expect(page.getByText('Associated start year 2022')).toBeVisible()
    })

    test.fixme('population link works', async ({ page }) => {
      await selectYear(page, 2022)
      await page.getByTestId('create-button').click()
      await expect(page.getByText(tagName)).toBeVisible()
      await page.getByTestId('population-link-button').click()
      // FIXME: If no students are tagged with the tag, it shows "Invalid tag id"
      await expect(page.getByText(`Tagged with: ${tagName}`)).toBeVisible()
      await page.goBack()
    })

    test('can create personal tags', async ({ page }) => {
      await page.getByTestId('personal-tag-toggle').click()
      await page.getByTestId('create-button').click()
      await expect(page.getByText(tagName)).toBeVisible()
      await expect(page.getByTestId(`${tagName}-visibility-icon`)).toBeVisible()
    })
  })

  test.describe('Adding tags to students and removing them works', () => {
    const studentInput = '477806,478275;   478953  479239\n   480080'
    const studentNumbers = studentInput.match(/[^\s,;]+/g)!

    test.beforeEach(async ({ page, context }) => {
      await init(page, '/study-programme', 'basic', context)
      await page.getByRole('link', { name: 'Matemaattisten tieteiden kandiohjelma' }).click()
      await page.getByTestId('TagsTab').click()
    })

    test('can add tags to students', async ({ page, context }) => {
      // NOTE: Navigating to each students' page takes time, fix?
      test.slow()
      test.setTimeout(120_000) // 2min

      await page.getByTestId('tag-name-text-field').getByRole('textbox').fill(tagName)
      await selectYear(page, 2022)
      await page.getByTestId('create-button').click()
      await expect(page.getByText(tagName)).toBeVisible()
      await page.getByTestId('add-students-button').click()
      await page.getByTestId('add-students-text-field').getByRole('textbox').fill(studentInput)
      await page.getByTestId('add-students-confirm-button').click()

      await expect(page.getByText('Students added to tag')).toBeVisible()

      await page.getByTestId('population-link-button').click()
      await expect(page.getByText('Matemaattisten tieteiden kandiohjelma')).toBeVisible()
      await expect(page.getByText('Class of 2022 - 2023')).toBeVisible()
      await expect(page.getByText(`Tagged with: ${tagName}`)).toBeVisible()
      await expect(page.getByText('Students (5)')).toBeVisible()

      await page.getByText('Students (5)').click()

      await Promise.all(studentNumbers.map(studentNumber => expect(page.getByText(studentNumber)).toBeVisible()))

      await Promise.all(
        studentNumbers.map(async studentNumber => {
          const studentPage = await context.newPage()
          await studentPage.goto(`/students/${studentNumber}`)
          await expect(studentPage.getByRole('heading', { name: 'Tags' })).toBeVisible()
          await expect(studentPage.getByText(tagName)).toBeVisible()
          await studentPage.close()
        })
      )

      await page.goBack()
      await deleteTag(page, tagName)
    })

    test('deleting a tag from tag view also removes it from students', async ({ page, context }) => {
      // NOTE: Navigating to each students' page takes time, fix?
      test.slow()
      test.setTimeout(180_000) // 4min

      await expect(page.getByText(tagName)).not.toBeVisible()
      await Promise.all(
        studentNumbers.map(async studentNumber => {
          const studentPage = await context.newPage()
          await studentPage.goto(`/students/${studentNumber}`)
          await expect(studentPage.getByRole('heading', { name: 'Tags' })).not.toBeVisible()
          await expect(studentPage.getByText(tagName)).not.toBeVisible()
          // await studentPage.close()
        })
      )
    })
  })
})
