import { test, expect } from '../../fixtures'

test.describe('BachelorHonours', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/curriculum-options/*', route =>
      route.fulfill({ json: [{ id: 'cur-1', name: '2020–2023', periodIds: ['period-1'], validFrom: '2020-08-01' }] })
    )
    await page.route('**/api/curriculum/*/*', route =>
      route.fulfill({
        json: {
          defaultProgrammeCourses: [],
          defaultProgrammeModules: [{ code: 'MAT-EXTRA' }],
          secondProgrammeCourses: [],
          secondProgrammeModules: [],
        },
      })
    )
  })

  test('shows a qualified student and their modules', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/Qualified')

    await expect(page.getByTestId('honours-chip-qualified')).toHaveText('Qualified for Honours')
    await expect(page.getByTestId('honours-chip-error')).toHaveCount(0)

    await page.getByText('Study modules').click()
    await expect(page.getByTestId('main-modules').locator('tbody tr')).toHaveText([
      /07\.05\.2020.*Matemaattisten tieteiden kandiohjelma \(KH50_001\).*Hyv\./,
      /08\.05\.2018.*Matematiikka, perusopinnot \(MAT110\).*4/,
      /25\.02\.2020.*Matematiikka, aineopinnot \(MAT210\).*4/,
    ])
    await expect(page.getByTestId('other-modules').locator('tbody tr')).toHaveText([/Extra module \(MAT-EXTRA\)/])
  })

  test('shows "Has not graduated" without a degree module', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/NotGraduated')

    await expect(page.getByTestId('honours-chip-not-qualified')).toHaveText('Not qualified for Honours')
    await expect(page.getByTestId('honours-chip-error')).toHaveText('Has not graduated')
  })

  test('shows "Did not graduate in time" after more than three years', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/GraduatedLate')

    await expect(page.getByTestId('honours-chip-not-qualified')).toBeVisible()
    await expect(page.getByTestId('honours-chip-error')).toHaveText('Did not graduate in time')
  })

  test('extends the time limit by the time the student was absent', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/GraduatedLateWithAbsence')

    await expect(page.getByTestId('honours-chip-qualified')).toBeVisible()
  })

  test('ignores absences outside the studies', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/GraduatedLateWithAbsenceOutsideStudies')

    await expect(page.getByTestId('honours-chip-error')).toHaveText('Did not graduate in time')
  })

  test('shows "Module grades too low" when a module grade is under 4', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/ModuleGradeTooLow')

    await expect(page.getByTestId('honours-chip-not-qualified')).toBeVisible()
    await expect(page.getByTestId('honours-chip-error')).toHaveText('Module grades too low')
  })

  test('asks for further inspection with too few main modules', async ({ mount, page }) => {
    await mount('pages/Students/BachelorHonours/TooFewMainModules')

    await expect(page.getByTestId('honours-chip-inspection')).toHaveText('Might need further inspection')
  })
})
