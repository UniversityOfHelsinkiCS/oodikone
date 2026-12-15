import { useState } from 'react'

import { YearFilter } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/YearFilter'
import type { CourseSearchState } from '@/pages/CourseStatistics'
import { ProviderOrganizationSelect } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/ResultTabs/tabs/settings/ProviderOrganizationSelect'
import type { AvailableStats } from '@/types/courseStat'

export const ProviderOrganizationSelectWrapper = ({
  availableStats,
  initialState,
}: {
  availableStats: AvailableStats
  initialState: CourseSearchState
}) => {
  const [openOrRegular, setOpenOrRegular] = useState(initialState)
  return (
    <ProviderOrganizationSelect
      availableStats={availableStats}
      openOrRegular={openOrRegular}
      toggleOpenAndRegularCourses={setOpenOrRegular}
    />
  )
}

export const YearFilterWrapper = ({
  initialFromYear,
  initialToYear,
  years,
}: {
  initialFromYear: number
  initialToYear: number
  years: { key: number; text: string; value: number }[]
}) => {
  const [fromYear, setFromYear] = useState(initialFromYear)
  const [toYear, setToYear] = useState(initialToYear)
  return (
    <YearFilter
      fromYear={fromYear}
      handleFromYearChange={event => setFromYear(event.target.value)}
      handleToYearChange={event => setToYear(event.target.value)}
      toYear={toYear}
      years={years}
    />
  )
}
