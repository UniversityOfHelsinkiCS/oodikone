import { StudentNameVisibilityToggle } from '@/components/common/StudentNameVisibilityToggle'
import { StudentInfoCard } from '@/pages/Students/StudentDetails/StudentInfoCard'
import type { StudentPageStudent } from '@oodikone/shared/types/studentData'
import { AppScaffold } from '../../AppScaffold'
import { student } from './fixtures'

const StudentInfoCardScenario = ({ student }: { student: StudentPageStudent }) => (
  <AppScaffold>
    <StudentNameVisibilityToggle />
    <StudentInfoCard student={student} />
  </AppScaffold>
)

export const Default = () => <StudentInfoCardScenario student={student()} />

export const WithoutCredits = () => (
  <StudentInfoCardScenario student={{ ...student(), credits: undefined as unknown as number }} />
)
