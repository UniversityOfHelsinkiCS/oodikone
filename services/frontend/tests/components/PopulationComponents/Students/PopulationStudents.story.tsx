import { PopulationStudents } from '@/components/PopulationComponents/Students'
import type { FormattedStudent } from '@oodikone/shared/types'
import { AppScaffold } from '../../../AppScaffold'

const students = [{ studentNumber: '010000001' }] as unknown as FormattedStudent[]

const columnFunction = (): [string[], string[]] => [['studentNumber'], []]

const formattingFunction = () => [{ studentNumber: '010000001' }]

const PopulationStudentsScenario = ({ programme, search }: { programme: string; search: string }) => (
  <AppScaffold search={search}>
    <PopulationStudents
      curriculum={null}
      filteredCourses={[]}
      filteredStudents={students}
      generalTabColumnFunction={columnFunction}
      generalTabFormattingFunction={formattingFunction}
      programme={programme}
      variant="population"
    />
  </AppScaffold>
)

export const BachelorSingleYear = () => <PopulationStudentsScenario programme="KH50_005" search="years=2020" />

export const BachelorMultipleYears = () => (
  <PopulationStudentsScenario programme="KH50_005" search="years=2020&years=2021" />
)

export const MasterSingleYear = () => <PopulationStudentsScenario programme="MH50_001" search="years=2020" />
