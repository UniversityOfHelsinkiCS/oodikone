import { test, expect } from '@playwright/experimental-ct-react'

import { absence, course, programmeCode, student } from './fixtures'
import { BachelorHonoursWrapper } from './Wrappers'

const degree = (date: string) => course(programmeCode, date, 'Hyv.', 'Matemaattisten tieteiden kandiohjelma')
const basic = (grade: string) => course('MAT110', '2018-05-08', grade, 'Matematiikka, perusopinnot')
const intermediate = (grade: string) => course('MAT210', '2020-02-25', grade, 'Matematiikka, aineopinnot')

const qualifiedCourses = [degree('2020-05-07'), basic('4'), intermediate('4')]

test.describe('BachelorHonours', () => {
  test.beforeEach(async ({ router }) => {
    await router.route('**/api/login', route => route.fulfill({ json: { user: { roles: [] } } }))
    await router.route('**/api/curriculum-options/*', route =>
      route.fulfill({ json: [{ id: 'cur-1', name: '2020–2023', periodIds: ['period-1'], validFrom: '2020-08-01' }] })
    )
    await router.route('**/api/curriculum/*/*', route =>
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
    const courses = [...qualifiedCourses, course('MAT-EXTRA', '2019-12-01', '5', 'Extra module')]
    await mount(
      <BachelorHonoursWrapper programmeCode={programmeCode} student={student({ courses, graduated: true })} />
    )

    await expect(page.locator('[data-cy="honours-chip-qualified"]')).toHaveText('Qualified for Honours')
    await expect(page.locator('[data-cy="honours-chip-error"]')).toHaveCount(0)

    await page.getByText('Study modules').click()
    await expect(page.locator('[data-cy="main-modules"] tbody tr')).toHaveText([
      /07\.05\.2020.*Matemaattisten tieteiden kandiohjelma \(KH50_001\).*Hyv\./,
      /08\.05\.2018.*Matematiikka, perusopinnot \(MAT110\).*4/,
      /25\.02\.2020.*Matematiikka, aineopinnot \(MAT210\).*4/,
    ])
    await expect(page.locator('[data-cy="other-modules"] tbody tr')).toHaveText([/Extra module \(MAT-EXTRA\)/])
  })

  test('shows "Has not graduated" without a degree module', async ({ mount, page }) => {
    await mount(
      <BachelorHonoursWrapper
        programmeCode={programmeCode}
        student={student({ courses: [basic('5'), intermediate('5')] })}
      />
    )

    await expect(page.locator('[data-cy="honours-chip-not-qualified"]')).toHaveText('Not qualified for Honours')
    await expect(page.locator('[data-cy="honours-chip-error"]')).toHaveText('Has not graduated')
  })

  test('shows "Did not graduate in time" after more than three years', async ({ mount, page }) => {
    const courses = [degree('2020-09-01'), basic('5'), intermediate('5')]
    await mount(
      <BachelorHonoursWrapper programmeCode={programmeCode} student={student({ courses, graduated: true })} />
    )

    await expect(page.locator('[data-cy="honours-chip-not-qualified"]')).toBeVisible()
    await expect(page.locator('[data-cy="honours-chip-error"]')).toHaveText('Did not graduate in time')
  })

  test('extends the time limit by the time the student was absent', async ({ mount, page }) => {
    const courses = [degree('2021-05-01'), basic('5'), intermediate('5')]
    await mount(
      <BachelorHonoursWrapper
        absentYears={[absence('2018-08-01', '2019-07-31')]}
        programmeCode={programmeCode}
        student={student({ courses, graduated: true })}
      />
    )

    await expect(page.locator('[data-cy="honours-chip-qualified"]')).toBeVisible()
  })

  test('ignores absences outside the studies', async ({ mount, page }) => {
    const courses = [degree('2021-05-01'), basic('5'), intermediate('5')]
    await mount(
      <BachelorHonoursWrapper
        absentYears={[absence('2016-08-01', '2017-07-31')]}
        programmeCode={programmeCode}
        student={student({ courses, graduated: true })}
      />
    )

    await expect(page.locator('[data-cy="honours-chip-error"]')).toHaveText('Did not graduate in time')
  })

  test('shows "Module grades too low" when a module grade is under 4', async ({ mount, page }) => {
    const courses = [degree('2020-05-07'), basic('3'), intermediate('5')]
    await mount(
      <BachelorHonoursWrapper programmeCode={programmeCode} student={student({ courses, graduated: true })} />
    )

    await expect(page.locator('[data-cy="honours-chip-not-qualified"]')).toBeVisible()
    await expect(page.locator('[data-cy="honours-chip-error"]')).toHaveText('Module grades too low')
  })

  test('asks for further inspection with too few main modules', async ({ mount, page }) => {
    const courses = [degree('2020-05-07'), basic('5')]
    await mount(
      <BachelorHonoursWrapper programmeCode={programmeCode} student={student({ courses, graduated: true })} />
    )

    await expect(page.locator('[data-cy="honours-chip-inspection"]')).toHaveText('Might need further inspection')
  })
})
