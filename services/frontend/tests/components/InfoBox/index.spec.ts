import { test, expect } from '../../fixtures'

const openButton = (cypress: string) => `${cypress}-info-box-button`
const content = (cypress: string) => `${cypress}-info-box-content`

test.describe('ExpandingInfoBox', () => {
  test('is closed until the info button is clicked', async ({ mount, page }) => {
    await mount('components/InfoBox/InfoBox/HiddenText')

    await expect(page.getByTestId(content('test'))).toBeHidden()
    await page.getByTestId(openButton('test')).click()
    await expect(page.getByTestId(content('test'))).toContainText('Hidden text')
  })

  test('closes from the close button', async ({ mount, page }) => {
    await mount('components/InfoBox/InfoBox/SomeText')

    await page.getByTestId(openButton('test')).click()
    await page.getByLabel('close-infobox').click()
    await expect(page.getByTestId(content('test'))).toBeHidden()
  })

  test('closes with Escape', async ({ mount, page }) => {
    await mount('components/InfoBox/InfoBox/SomeText')

    await page.getByTestId(openButton('test')).click()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId(content('test'))).toBeHidden()
  })

  test('renders markdown and raw html', async ({ mount, page }) => {
    await mount('components/InfoBox/InfoBox/MarkdownAndHtml')

    await page.getByTestId(openButton('test')).click()
    const dialog = page.getByTestId(content('test'))
    await expect(dialog.locator('strong')).toHaveText('Bold title')
    await expect(dialog.getByRole('listitem')).toHaveText(['first', 'second'])
    await expect(dialog.locator('b')).toHaveText('raw')
  })

  test('resolves content given as a function of the theme', async ({ mount, page }) => {
    await mount('components/InfoBox/InfoBox/Themed')

    await page.getByTestId(openButton('themed')).click()
    await expect(page.getByTestId(content('themed'))).toContainText(/Primary colour is #|rgb/)
  })
})

const infoBoxes = [
  ['StudentsOfTheFaculty', 'students-of-the-faculty', 'Taulukon luvut on'],
  ['GraduatedOfTheFaculty', 'graduated-of-the-faculty', 'Sisältää kyseisenä'],
  ['ThesisWritersOfTheFaculty', 'thesis-writers-of-the-faculty', 'Sisältää kyseisenä'],
  ['CreditsProducedByTheFaculty', 'credits-produced-by-the-faculty', 'Sisältää opintopisteet'],
  ['FacultyProgress', 'faculty-progress', 'Yliopistoon kuuluvien eri tiedekunnissa'],
  ['StudentStatistics', 'StudentStatistics', 'Table - Students'],
  ['AttemptStatistics', 'AttemptStatistics', 'Table - Attempts'],
] as const

test.describe('Info box contents', () => {
  for (const [story, cypress, expected] of infoBoxes) {
    test(`${cypress} shows its explanation`, async ({ mount, page }) => {
      await mount(`components/InfoBox/InfoBox/${story}`)

      await page.getByTestId(openButton(cypress)).click()
      await expect(page.getByTestId(content(cypress))).toContainText(expected)
    })
  }
})
