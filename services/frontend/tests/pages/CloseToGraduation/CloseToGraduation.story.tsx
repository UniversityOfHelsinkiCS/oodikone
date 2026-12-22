import { CloseToGraduation } from '@/pages/CloseToGraduation'
import { AppScaffold } from '../../AppScaffold'
import { programmeCodes } from './fixtures'

const CloseToGraduationScenario = ({ search }: { search?: string }) => (
  <AppScaffold search={search}>
    <CloseToGraduation />
  </AppScaffold>
)

export const Default = () => <CloseToGraduationScenario />

export const MathematicsInUrl = () => <CloseToGraduationScenario search={`programme=${programmeCodes.mathematics}`} />

export const MasterProgrammeInUrl = () => (
  <CloseToGraduationScenario search={`programme=${programmeCodes.computerScienceMaster}`} />
)

export const UnknownFiltersInUrl = () => <CloseToGraduationScenario search="programme=UNKNOWN&faculty=H99" />
