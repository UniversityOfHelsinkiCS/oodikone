import { StudentNameVisibilityToggle } from '@/components/common/StudentNameVisibilityToggle'
import { BachelorHonours } from '@/pages/Students/StudentDetails/BachelorHonours'
import { StudentInfoCard } from '@/pages/Students/StudentDetails/StudentInfoCard'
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
