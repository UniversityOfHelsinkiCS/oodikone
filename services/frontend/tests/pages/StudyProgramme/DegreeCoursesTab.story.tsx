import { CurriculumProvider } from '@/hooks/useCurriculum'
import { DegreeCoursesTab, DegreeSettingsTab } from '@/pages/StudyProgramme/DegreeCoursesTab'
import { AppScaffold } from '../../AppScaffold'

const DegreeCoursesTabScenario = ({ initialTab, programme }: { initialTab?: DegreeSettingsTab; programme: string }) => (
  <AppScaffold>
    <CurriculumProvider programmeCode={programme} year={2024}>
      <DegreeCoursesTab degreeProgramme={programme} initialTab={initialTab} />
    </CurriculumProvider>
  </AppScaffold>
)

export const KH50 = () => <DegreeCoursesTabScenario programme="KH50_001" />

export const KH50Visibility = () => <DegreeCoursesTabScenario initialTab="visibility" programme="KH50_001" />

export const KH90 = () => <DegreeCoursesTabScenario programme="KH90_001" />

export const MH50 = () => <DegreeCoursesTabScenario programme="MH50_001" />
