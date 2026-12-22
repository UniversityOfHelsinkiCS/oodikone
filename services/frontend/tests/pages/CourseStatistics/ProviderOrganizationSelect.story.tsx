import { useState } from 'react'

import type { CourseSearchState } from '@/pages/CourseStatistics'
import { ProviderOrganizationSelect } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/settings/ProviderOrganizationSelect'
import type { AvailableStats } from '@/types/courseStat'

const ProviderOrganizationSelectScenario = ({ availableStats }: { availableStats: AvailableStats }) => {
  const [openOrRegular, setOpenOrRegular] = useState<CourseSearchState>('unifyStats')
  return (
    <ProviderOrganizationSelect
      availableStats={availableStats}
      openOrRegular={openOrRegular}
      toggleOpenAndRegularCourses={setOpenOrRegular}
    />
  )
}

export const AllAvailable = () => (
  <ProviderOrganizationSelectScenario availableStats={{ unify: true, university: true, open: true }} />
)

export const OpenUniversityUnavailable = () => (
  <ProviderOrganizationSelectScenario availableStats={{ unify: true, university: true, open: false }} />
)

export const UniversityUnavailable = () => (
  <ProviderOrganizationSelectScenario availableStats={{ unify: true, university: false, open: true }} />
)
