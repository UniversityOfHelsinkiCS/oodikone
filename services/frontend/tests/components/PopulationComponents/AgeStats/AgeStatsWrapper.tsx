import { AgeStats } from '@/components/PopulationComponents/AgeStats'
import type { FormattedStudent } from '@oodikone/shared/types'
import { ReduxWrapper } from '../../../ReduxWrapper'

export const AgeStatsWrapper = ({ programme, students }: { programme: string; students: FormattedStudent[] }) => (
  <ReduxWrapper component={<AgeStats filteredStudents={students} query={{ programme }} />} />
)
