import { StudentGraphs } from '@/pages/Students/StudentDetails/StudentGraphs'
import { AppScaffold } from '../../AppScaffold'
import { course, student } from './fixtures'

const courses = [course('MAT11001', '2021-10-01', '3'), course('MAT11002', '2022-03-01', '5')]

export const TwoCourses = () => (
  <AppScaffold>
    <StudentGraphs absences={[]} graphYearStart={null} selectedStudyPlanId={null} student={student({ courses })} />
  </AppScaffold>
)
