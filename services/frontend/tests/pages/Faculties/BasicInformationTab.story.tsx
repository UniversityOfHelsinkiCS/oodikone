import { useState } from 'react'

import { BasicInformationTab } from '@/pages/Faculties/BasicInformationTab'
import { AppScaffold } from '../../AppScaffold'
import { faculty } from './fixtures'

export const Default = () => {
  const [specialGroups, setSpecialGroups] = useState(false)
  const [studyProgrammes, setStudyProgrammes] = useState(false)
  return (
    <AppScaffold>
      <BasicInformationTab
        faculty={faculty}
        setSpecialGroups={setSpecialGroups}
        setStudyProgrammes={setStudyProgrammes}
        specialGroups={specialGroups}
        studyProgrammes={studyProgrammes}
      />
    </AppScaffold>
  )
}
