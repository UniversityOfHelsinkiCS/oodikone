import { CoursePopulationLanguageDist } from '@/components/CoursePopulation/CoursePopulationLanguageDist'
import type { FormattedStudent } from '@oodikone/shared/types'

type Attainment = { date: string; language: string | null }

export const LanguageDistWrapper = ({ attainments }: { attainments: Record<string, Attainment[]> }) => (
  <CoursePopulationLanguageDist
    courseAttainments={new Map(Object.entries(attainments)) as unknown as Map<string, FormattedStudent['courses']>}
    students={Object.keys(attainments).map(studentNumber => ({ studentNumber }) as FormattedStudent)}
  />
)
