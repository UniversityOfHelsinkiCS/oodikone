import { useState } from 'react'

import { BasicInformationTab } from '@/pages/Faculties/BasicInformationTab'
import { GraduationTimesTab } from '@/pages/Faculties/GraduationTimesTab'
import { StudentsByStartingYearTab } from '@/pages/Faculties/StudentsByStartingYearTab'
import type { GetFacultiesResponse } from '@/types/api/faculty'
import { ReduxWrapper } from '../../ReduxWrapper'

export const BasicInformationTabWrapper = ({ faculty }: { faculty: GetFacultiesResponse }) => {
  const [specialGroups, setSpecialGroups] = useState(false)
  const [studyProgrammes, setStudyProgrammes] = useState(false)
  return (
    <ReduxWrapper
      component={
        <BasicInformationTab
          faculty={faculty}
          setSpecialGroups={setSpecialGroups}
          setStudyProgrammes={setStudyProgrammes}
          specialGroups={specialGroups}
          studyProgrammes={studyProgrammes}
        />
      }
    />
  )
}

export const StudentsByStartingYearTabWrapper = ({ faculty }: { faculty: GetFacultiesResponse }) => {
  const [specialGroups, setSpecialGroups] = useState(false)
  return (
    <ReduxWrapper
      component={
        <StudentsByStartingYearTab
          faculty={faculty}
          requiredRights={{ fullAccessToStudentData: false, programmeRights: [] }}
          setSpecialGroups={setSpecialGroups}
          specialGroups={specialGroups}
        />
      }
    />
  )
}

export const GraduationTimesTabWrapper = ({ faculty }: { faculty: GetFacultiesResponse }) => {
  const [studyProgrammes, setStudyProgrammes] = useState(false)
  return (
    <ReduxWrapper
      component={
        <GraduationTimesTab
          faculty={faculty}
          setStudyProgrammes={setStudyProgrammes}
          studyProgrammes={studyProgrammes}
        />
      }
    />
  )
}
