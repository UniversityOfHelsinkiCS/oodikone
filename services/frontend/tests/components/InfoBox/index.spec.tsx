import { test, expect } from '../../fixtures'

import { courseStatisticsToolTips } from '@/common/InfoToolTips/courseStatistics'
import { facultyToolTips } from '@/common/InfoToolTips/faculty'
import { ExpandingInfoBox } from '@/components/InfoBox/ExpandingInfoBox'
import { ThemedInfoBoxWrapper } from './ThemedInfoBoxWrapper'

const openButton = (cypress: string) => `${cypress}-info-box-button`
const content = (cypress: string) => `${cypress}-info-box-content`

test.describe('ExpandingInfoBox', () => {
  test('is closed until the info button is clicked', async ({ mount, page }) => {
    await mount(<ExpandingInfoBox content="Hidden text" cypress="test" />)

    await expect(page.getByTestId(content('test'))).toBeHidden()
    await page.getByTestId(openButton('test')).click()
    await expect(page.getByTestId(content('test'))).toContainText('Hidden text')
  })

  test('closes from the close button', async ({ mount, page }) => {
    await mount(<ExpandingInfoBox content="Some text" cypress="test" />)

    await page.getByTestId(openButton('test')).click()
    await page.getByLabel('close-infobox').click()
    await expect(page.getByTestId(content('test'))).toBeHidden()
  })

  test('closes with Escape', async ({ mount, page }) => {
    await mount(<ExpandingInfoBox content="Some text" cypress="test" />)

    await page.getByTestId(openButton('test')).click()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId(content('test'))).toBeHidden()
  })

  test('renders markdown and raw html', async ({ mount, page }) => {
    await mount(<ExpandingInfoBox content={'**Bold title**\n\n- first\n- second\n\n<b>raw</b>'} cypress="test" />)

    await page.getByTestId(openButton('test')).click()
    const dialog = page.getByTestId(content('test'))
    await expect(dialog.locator('strong')).toHaveText('Bold title')
    await expect(dialog.getByRole('listitem')).toHaveText(['first', 'second'])
    await expect(dialog.locator('b')).toHaveText('raw')
  })

  test('resolves content given as a function of the theme', async ({ mount, page }) => {
    await mount(<ThemedInfoBoxWrapper />)

    await page.getByTestId(openButton('themed')).click()
    await expect(page.getByTestId(content('themed'))).toContainText(/Primary colour is #|rgb/)
  })
})

const infoBoxes = [
  ['students-of-the-faculty', facultyToolTips.basicInformationTab.studentsOfTheFaculty, 'Taulukon luvut on'],
  ['graduated-of-the-faculty', facultyToolTips.basicInformationTab.graduatedOfTheFaculty, 'Sisältää kyseisenä'],
  [
    'thesis-writers-of-the-faculty',
    facultyToolTips.basicInformationTab.thesisWritersOfTheFaculty,
    'Sisältää kyseisenä',
  ],
  [
    'credits-produced-by-the-faculty',
    facultyToolTips.basicInformationTab.creditsProducedByTheFaculty,
    'Sisältää opintopisteet',
  ],
  ['faculty-progress', facultyToolTips.common.studentProgressUniversity, 'Yliopistoon kuuluvien eri tiedekunnissa'],
  ['StudentStatistics', courseStatisticsToolTips.tables.STUDENTS.fi, 'Table - Students'],
  ['AttemptStatistics', courseStatisticsToolTips.tables.ATTEMPTS.fi, 'Table - Attempts'],
] as const

test.describe('Info box contents', () => {
  for (const [cypress, text, expected] of infoBoxes) {
    test(`${cypress} shows its explanation`, async ({ mount, page }) => {
      await mount(<ExpandingInfoBox content={text} cypress={cypress} />)

      await page.getByTestId(openButton(cypress)).click()
      await expect(page.getByTestId(content(cypress))).toContainText(expected)
    })
  }
})
