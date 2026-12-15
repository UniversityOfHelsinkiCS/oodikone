import { StudentNameVisibilityToggle } from '@/components/common/StudentNameVisibilityToggle'
import { BachelorHonours } from '@/pages/Students/StudentDetails/BachelorHonours'
import { StudentGraphs } from '@/pages/Students/StudentDetails/StudentGraphs'
import { StudentInfoCard } from '@/pages/Students/StudentDetails/StudentInfoCard'
import { StudentSearch } from '@/pages/Students/StudentSearch'
import type { Absence } from '@/types/students'
import type { StudentPageStudent } from '@oodikone/shared/types/studentData'
import { ReduxWrapper } from '../../ReduxWrapper'

export const BachelorHonoursWrapper = ({
  absentYears = [],
  programmeCode,
  student,
}: {
  absentYears?: Absence[]
  programmeCode: string
  student: StudentPageStudent
}) => (
  <ReduxWrapper
    component={<BachelorHonours absentYears={absentYears} programmeCode={programmeCode} student={student} />}
  />
)

export const StudentInfoCardWrapper = ({ student }: { student: StudentPageStudent }) => (
  <ReduxWrapper
    component={
      <>
        <StudentNameVisibilityToggle />
        <StudentInfoCard student={student} />
      </>
    }
  />
)

export const StudentGraphsWrapper = ({ student }: { student: StudentPageStudent }) => (
  <ReduxWrapper
    component={<StudentGraphs absences={[]} graphYearStart={null} selectedStudyPlanId={null} student={student} />}
  />
)

export const StudentSearchWrapper = () => (
  <ReduxWrapper
    component={
      <>
        <StudentNameVisibilityToggle />
        <StudentSearch />
      </>
    }
  />
)
