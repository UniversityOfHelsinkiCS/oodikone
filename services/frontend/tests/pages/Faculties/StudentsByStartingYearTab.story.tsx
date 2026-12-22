import { useState } from 'react'

import { StudentsByStartingYearTab } from '@/pages/Faculties/StudentsByStartingYearTab'
import { AppScaffold } from '../../AppScaffold'
import { faculty } from './fixtures'

export const Default = () => {
  const [specialGroups, setSpecialGroups] = useState(false)
  return (
    <AppScaffold>
      <StudentsByStartingYearTab
        faculty={faculty}
        requiredRights={{ fullAccessToStudentData: false, programmeRights: [] }}
        setSpecialGroups={setSpecialGroups}
        specialGroups={specialGroups}
      />
    </AppScaffold>
  )
}
