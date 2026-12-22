import { CoursePopulationLanguageDist } from '@/components/CoursePopulation/CoursePopulationLanguageDist'
import type { FormattedStudent } from '@oodikone/shared/types'

type Attainment = { date: string; language: string | null }

const LanguageDistScenario = ({ attainments }: { attainments: Record<string, Attainment[]> }) => (
  <CoursePopulationLanguageDist
    courseAttainments={new Map(Object.entries(attainments)) as unknown as Map<string, FormattedStudent['courses']>}
    students={Object.keys(attainments).map(studentNumber => ({ studentNumber }) as FormattedStudent)}
  />
)

export const MixedLanguages = () => (
  <LanguageDistScenario
    attainments={{
      '001': [{ date: '2022-01-01', language: 'fi' }],
      '002': [
        { date: '2022-05-01', language: 'sv' },
        { date: '2021-05-01', language: 'fi' },
      ],
      '003': [
        { date: '2021-01-01', language: null },
        { date: '2022-01-01', language: 'en' },
      ],
      '004': [],
    }}
  />
)

export const UnknownLanguageCode = () => (
  <LanguageDistScenario attainments={{ '001': [{ date: '2022-01-01', language: 'de' }] }} />
)

export const NoLanguages = () => (
  <LanguageDistScenario attainments={{ '001': [{ date: '2022-01-01', language: null }], '002': [] }} />
)
