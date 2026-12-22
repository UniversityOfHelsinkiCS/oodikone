import { useState } from 'react'

import { GraduationTimesTab } from '@/pages/Faculties/GraduationTimesTab'
import { AppScaffold } from '../../AppScaffold'
import { faculty } from './fixtures'

export const Default = () => {
  const [studyProgrammes, setStudyProgrammes] = useState(false)
  return (
    <AppScaffold>
      <GraduationTimesTab faculty={faculty} setStudyProgrammes={setStudyProgrammes} studyProgrammes={studyProgrammes} />
    </AppScaffold>
  )
}
