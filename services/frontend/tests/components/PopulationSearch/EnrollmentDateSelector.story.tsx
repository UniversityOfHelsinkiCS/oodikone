import { useState } from 'react'

import { EnrollmentDateSelector } from '@/components/PopulationSearch/EnrollmentDateSelector'

const currentYear = new Date().getFullYear()

const EnrollmentDateSelectorScenario = ({ initialYear }: { initialYear: number }) => {
  const [year, setYear] = useState(initialYear)
  return <EnrollmentDateSelector setYear={setYear} year={year} />
}

export const Year2017 = () => <EnrollmentDateSelectorScenario initialYear={2017} />

export const Year2018 = () => <EnrollmentDateSelectorScenario initialYear={2018} />

export const Year2020 = () => <EnrollmentDateSelectorScenario initialYear={2020} />

export const CurrentYear = () => <EnrollmentDateSelectorScenario initialYear={currentYear} />
