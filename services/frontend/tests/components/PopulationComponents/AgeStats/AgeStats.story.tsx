import { AgeStats } from '@/components/PopulationComponents/AgeStats'
import type { FormattedStudent } from '@oodikone/shared/types'
import { AppScaffold } from '../../../AppScaffold'

const programme = 'KH50_001'

const student = (birthdate: string, programmeCode: string, startDate: string): FormattedStudent =>
  ({
    birthdate,
    studyRights: [{ studyRightElements: [{ code: programmeCode, startDate }] }],
  }) as unknown as FormattedStudent

// Current ages on 2026-06-15 are 19.5, 21.5, 22.5, 24.5 and 31.5
const students = [
  student('2006-12-15', programme, '2025-12-15'),
  student('2004-12-15', programme, '2023-12-15'),
  student('2003-12-15', programme, '2022-12-15'),
  student('2001-12-15', programme, '2022-12-15'),
  student('1994-12-15', 'KH10_001', '2014-12-15'),
]

export const Default = () => (
  <AppScaffold>
    <AgeStats filteredStudents={students} query={{ programme }} />
  </AppScaffold>
)
