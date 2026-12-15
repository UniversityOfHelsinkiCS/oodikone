import { useState } from 'react'

import { EnrollmentDateSelector } from '@/components/PopulationSearch/EnrollmentDateSelector'

export const EnrollmentDateSelectorWrapper = ({ initialYear }: { initialYear: number }) => {
  const [year, setYear] = useState(initialYear)
  return <EnrollmentDateSelector setYear={setYear} year={year} />
}
