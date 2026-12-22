import { useState } from 'react'

import { YearFilter } from '@/pages/CourseStatistics/CourseTab/SingleCourseStats/YearFilter'

const years = [2016, 2017, 2018, 2019, 2020].map(year => ({
  key: year,
  text: `${year}-${year + 1}`,
  value: year,
}))

const YearFilterScenario = ({ initialFromYear, initialToYear }: { initialFromYear: number; initialToYear: number }) => {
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

export const From2016To2020 = () => <YearFilterScenario initialFromYear={2016} initialToYear={2020} />

export const From2016To2018 = () => <YearFilterScenario initialFromYear={2016} initialToYear={2018} />

export const From2018To2020 = () => <YearFilterScenario initialFromYear={2018} initialToYear={2020} />

export const OutsideAvailableYears = () => <YearFilterScenario initialFromYear={2010} initialToYear={2030} />
