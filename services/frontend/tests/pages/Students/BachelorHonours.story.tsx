import { BachelorHonours } from '@/pages/Students/StudentDetails/BachelorHonours'
import type { Absence } from '@/types/students'
import { AppScaffold } from '../../AppScaffold'
import { absence, course, programmeCode, student } from './fixtures'

const degree = (date: string) => course(programmeCode, date, 'Hyv.', 'Matemaattisten tieteiden kandiohjelma')
const basic = (grade: string) => course('MAT110', '2018-05-08', grade, 'Matematiikka, perusopinnot')
const intermediate = (grade: string) => course('MAT210', '2020-02-25', grade, 'Matematiikka, aineopinnot')

type Course = ReturnType<typeof course>

const BachelorHonoursScenario = ({
  absentYears = [],
  courses,
  graduated = true,
}: {
  absentYears?: Absence[]
  courses: Course[]
  graduated?: boolean
}) => (
  <AppScaffold>
    <BachelorHonours
      absentYears={absentYears}
      programmeCode={programmeCode}
      student={student({ courses, graduated })}
    />
  </AppScaffold>
)

export const Qualified = () => (
  <BachelorHonoursScenario
    courses={[
      degree('2020-05-07'),
      basic('4'),
      intermediate('4'),
      course('MAT-EXTRA', '2019-12-01', '5', 'Extra module'),
    ]}
  />
)

export const NotGraduated = () => (
  <BachelorHonoursScenario courses={[basic('5'), intermediate('5')]} graduated={false} />
)

export const GraduatedLate = () => (
  <BachelorHonoursScenario courses={[degree('2020-09-01'), basic('5'), intermediate('5')]} />
)

export const GraduatedLateWithAbsence = () => (
  <BachelorHonoursScenario
    absentYears={[absence('2018-08-01', '2019-07-31')]}
    courses={[degree('2021-05-01'), basic('5'), intermediate('5')]}
  />
)

export const GraduatedLateWithAbsenceOutsideStudies = () => (
  <BachelorHonoursScenario
    absentYears={[absence('2016-08-01', '2017-07-31')]}
    courses={[degree('2021-05-01'), basic('5'), intermediate('5')]}
  />
)

export const ModuleGradeTooLow = () => (
  <BachelorHonoursScenario courses={[degree('2020-05-07'), basic('3'), intermediate('5')]} />
)

export const TooFewMainModules = () => <BachelorHonoursScenario courses={[degree('2020-05-07'), basic('5')]} />
